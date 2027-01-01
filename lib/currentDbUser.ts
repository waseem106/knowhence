import { auth, currentUser } from "@clerk/nextjs/server";
import { dbConnect } from "@/lib/dbConnect";
import { User } from "@/model/User";

function isDuplicateKeyError(error: unknown) {
  return (error as { code?: number } | null)?.code === 11000;
}

/**
 * Returns the database record of the signed-in user, creating it on first use.
 * Returns null when nobody is signed in. The identity always comes from the
 * Clerk session, never from the request body.
 */
export async function getCurrentDbUser() {
  const { userId } = await auth();
  if (!userId) return null;

  await dbConnect();
  const existing = await User.findOne({ clerkId: userId });
  if (existing) return existing;

  const clerkUser = await currentUser();
  const primaryEmail = clerkUser?.primaryEmailAddress;
  if (!primaryEmail || primaryEmail.verification?.status !== "verified") {
    throw new Error("The signed-in user has no verified email address");
  }

  try {
    // Records made before clerkId existed are matched by their verified email.
    return await User.findOneAndUpdate(
      { email: primaryEmail.emailAddress },
      {
        $set: { clerkId: userId },
        $setOnInsert: { name: clerkUser.fullName ?? "" },
      },
      { upsert: true, returnDocument: "after" }
    );
  } catch (error) {
    // Two first requests at once: the other one created the record.
    if (isDuplicateKeyError(error)) return User.findOne({ clerkId: userId });
    throw error;
  }
}
