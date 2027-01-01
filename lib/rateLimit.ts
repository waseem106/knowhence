import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import type { Visitor } from "@/lib/visitor";
import { RateLimit } from "@/model/RateLimit";

/**
 * Questions per day (UTC). Every question costs a web search, and the free
 * search plan allows about 33 a day, so guests can never use all of them.
 */
export const DAILY_LIMITS = {
  user: 20,
  guest: 3,
  /** Stops people getting more by clearing their cookies. */
  network: 10,
  allGuests: 25,
};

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

const personalLimit = (visitor: Visitor) =>
  visitor.user
    ? { name: `user:${visitor.user._id}`, limit: DAILY_LIMITS.user }
    : { name: `guest:${visitor.guestId}`, limit: DAILY_LIMITS.guest };

/** A guest who hasn't asked anything yet has no visitor record. */
export async function countQuestionsLeft(visitor: Visitor | null) {
  if (!visitor) return { left: DAILY_LIMITS.guest, limit: DAILY_LIMITS.guest };
  const { name, limit } = personalLimit(visitor);
  const counter = await RateLimit.findById(counterId(name));
  return { left: Math.max(limit - (counter?.count ?? 0), 0), limit };
}

/** Counts a question. Returns a response to send if the limit is reached. */
export async function chargeQuestion(visitor: Visitor, req: Request) {
  const { name, limit } = personalLimit(visitor);
  if (!(await isWithinLimit(name, limit))) {
    return visitor.user
      ? limitReached(
          "user_limit",
          `You've reached today's limit of ${limit} questions. Please come back tomorrow.`
        )
      : limitReached(
          "guest_limit",
          `You've used today's ${limit} free questions. Sign up for free to keep going.`
        );
  }
  if (visitor.user) return null;

  if (
    !(await isWithinLimit(`network:${networkKey(req)}`, DAILY_LIMITS.network)) ||
    !(await isWithinLimit("all-guests", DAILY_LIMITS.allGuests))
  ) {
    return limitReached(
      "guest_limit",
      "Today's free questions are used up. Sign up for free to keep going."
    );
  }
  return null;
}
