/** Stand-ins for the Clerk session, cookies and network of one browser. */
export const session = {
  userId: null as string | null,
  email: "",
  verified: true,
  ip: "203.0.113.1",
  cookies: new Map<string, string>(),
};

/** Work the server keeps doing after its response is sent. */
export const background: Promise<unknown>[] = [];

export function resetSession() {
  signIn(null);
  session.ip = "203.0.113.1";
  session.cookies.clear();
  background.length = 0;
}

export function signIn(
  userId: string | null,
  email = `${userId}@example.test`
) {
  session.userId = userId;
  session.email = email;
  session.verified = true;
}

export const after = (work: () => Promise<unknown>) => background.push(work());

export const headersMock = {
  cookies: async () => ({
    get: (name: string) => {
      const value = session.cookies.get(name);
      return value === undefined ? undefined : { name, value };
    },
  }),
};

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
