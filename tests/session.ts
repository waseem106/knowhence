/** A stand-in for the Clerk session, shared by the tests. */
export const session = {
  userId: null as string | null,
  email: "",
  verified: true,
};

export function signIn(
  userId: string | null,
  email = `${userId}@example.test`
) {
  session.userId = userId;
  session.email = email;
  session.verified = true;
}

export const clerkServerMock = {
  auth: async () => ({ userId: session.userId }),
  currentUser: async () =>
    session.userId && {
      fullName: "Test User",
      primaryEmailAddress: {
        emailAddress: session.email,
        verification: { status: session.verified ? "verified" : "unverified" },
      },
    },
};
