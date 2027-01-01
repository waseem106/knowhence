import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentDbUser } from "@/lib/currentDbUser";
import { dbConnect } from "@/lib/dbConnect";
import { SearchInput } from "@/model/SearchInput";

const GUEST_COOKIE = "guest_id";
const GUEST_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

type DbUser = NonNullable<Awaited<ReturnType<typeof getCurrentDbUser>>>;

/** Who is asking: a signed-in user, or a guest known only by a random cookie. */
export type Visitor =
  | { user: DbUser; guestId: null }
  | { user: null; guestId: string };

async function readGuestId() {
  const value = (await cookies()).get(GUEST_COOKIE)?.value;
  return z.uuid().safeParse(value).data ?? null;
}

/** Returns null for a signed-out visitor who hasn't asked anything yet. */
export async function getVisitor(): Promise<Visitor | null> {
  const [user, guestId] = await Promise.all([getCurrentDbUser(), readGuestId()]);

  if (user) {
    if (guestId) {
      // Searches made before signing up move into the user's Library.
      await SearchInput.updateMany(
        { guestId },
        { $set: { user: user._id }, $unset: { guestId: 1 } },
        { timestamps: false }
      );
    }
    return { user, guestId: null };
  }

  if (!guestId) return null;
  await dbConnect();
  return { user: null, guestId };
}

export async function createGuest(): Promise<Visitor> {
  await dbConnect();
  return { user: null, guestId: crypto.randomUUID() };
}

/** The fields that mark a search as this visitor's. Never empty. */
export function ownerOf(visitor: Visitor) {
  return visitor.user
    ? { user: visitor.user._id }
    : { guestId: visitor.guestId };
}

export function rememberGuest(res: NextResponse, visitor: Visitor) {
  if (!visitor.guestId) return;
  res.cookies.set(GUEST_COOKIE, visitor.guestId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: GUEST_COOKIE_MAX_AGE,
    path: "/",
  });
}
