import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import type { Visitor } from "@/lib/visitor";
import { RateLimit } from "@/model/RateLimit";
import type { AnswerMode } from "@/model/SearchInput";

/** Questions per day (UTC), counted separately for each way of answering. */
export const DAILY_LIMITS = {
  // Each one costs a search, and the free search plan allows about 33 a day.
  web: {
    user: 20,
    guest: 3,
    /** Stops people getting more by clearing their cookies. */
    network: 10,
    /** Leaves some of the plan for people with an account. */
    allGuests: 25,
  },
  // These only use the AI models, whose free plans allow more.
  direct: { user: 40, guest: 10, network: 30, allGuests: 80 },
} satisfies Record<AnswerMode, object>;

function endOfDay() {
  const end = new Date();
  end.setUTCHours(24, 0, 0, 0);
  return end;
}

const counterId = (name: string) =>
  `${name}:${endOfDay().toISOString().slice(0, 10)}`;

/** Counts one use. The count is a single database operation, so it can't be raced. */
async function isWithinLimit(name: string, limit: number) {
  const expiresAt = endOfDay();
  const increment = () =>
    RateLimit.findOneAndUpdate(
      { _id: counterId(name) },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: "after" }
    );
  const counter = await increment().catch((error) => {
    // Two first uses at once: the counter exists now, so count again.
    if (error?.code === 11000) return increment();
    throw error;
  });
  return counter.count <= limit;
}

/** An IPv6 connection owns a whole /64 block, so only that part is compared. */
export function networkOf(ip: string) {
  if (!ip.includes(":") || ip.includes(".")) return ip.split(":").at(-1)!;
  const [head, tail] = ip.split("::").map((part) => part.split(":").filter(Boolean));
  const groups = tail
    ? [...head, ...Array(8 - head.length - tail.length).fill("0"), ...tail]
    : head;
  return groups.slice(0, 4).join(":");
}

function networkKey(req: Request) {
  // Vercel sets these headers itself, so visitors can't fake them there.
  const ip =
    req.headers.get("x-real-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "unknown";
  // Addresses are personal data, so only a keyed hash is stored.
  return createHmac("sha256", process.env.CLERK_SECRET_KEY ?? "")
    .update(networkOf(ip))
    .digest("hex");
}

function limitReached(code: "guest_limit" | "user_limit", error: string) {
  const seconds = Math.ceil((endOfDay().getTime() - Date.now()) / 1000);
  return NextResponse.json(
    { code, error },
    { status: 429, headers: { "Retry-After": String(seconds) } }
  );
}

/** Web searches came first, so their counters have no prefix. */
const counterName = (mode: AnswerMode, name: string) =>
  mode === "web" ? name : `${mode}-${name}`;

const personalLimit = (visitor: Visitor, mode: AnswerMode) => {
  const [name, limit] = visitor.user
    ? [`user:${visitor.user._id}`, DAILY_LIMITS[mode].user]
    : [`guest:${visitor.guestId}`, DAILY_LIMITS[mode].guest];
  return { name: counterName(mode, name), limit };
};

/** A guest who hasn't asked anything yet has no visitor record. */
export async function countQuestionsLeft(
  visitor: Visitor | null,
  mode: AnswerMode
) {
  if (!visitor) {
    const limit = DAILY_LIMITS[mode].guest;
    return { left: limit, limit };
  }
  const { name, limit } = personalLimit(visitor, mode);
  const counter = await RateLimit.findById(counterId(name));
  return { left: Math.max(limit - (counter?.count ?? 0), 0), limit };
}

const limitWords = {
  web: {
    questions: "web searches",
    advice: "Turn off web search to keep asking",
  },
  direct: {
    questions: "questions without web search",
    advice: "Turn on web search to keep asking",
  },
} satisfies Record<AnswerMode, object>;

/** Counts a question. Returns a response to send if the limit is reached. */
export async function chargeQuestion(
  visitor: Visitor,
  mode: AnswerMode,
  req: Request
) {
  const { questions, advice } = limitWords[mode];
  const { name, limit } = personalLimit(visitor, mode);
  if (!(await isWithinLimit(name, limit))) {
    return visitor.user
      ? limitReached(
          "user_limit",
          `You've used today's ${limit} ${questions}. ${advice}, or come back tomorrow.`
        )
      : limitReached(
          "guest_limit",
          `You've used today's ${limit} free ${questions}. ${advice}, or sign up for free.`
        );
  }
  if (visitor.user) return null;

  const { network, allGuests } = DAILY_LIMITS[mode];
  if (
    !(await isWithinLimit(
      counterName(mode, `network:${networkKey(req)}`),
      network
    )) ||
    !(await isWithinLimit(counterName(mode, "all-guests"), allGuests))
  ) {
    return limitReached(
      "guest_limit",
      `Today's free ${questions} are used up. ${advice}, or sign up for free.`
    );
  }
  return null;
}
