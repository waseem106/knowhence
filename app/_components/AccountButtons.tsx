"use client";
import { SignUpButton, useClerk, useUser } from "@clerk/nextjs";

const style =
  "min-h-11 rounded-xl border bg-card px-4 text-[0.9375rem] font-semibold hover:border-primary";

export default function AccountButtons() {
  const { isLoaded, isSignedIn } = useUser();
  const { openUserProfile } = useClerk();
  if (!isLoaded) return <div className="h-11" />;
  return isSignedIn ? (
    <button type="button" onClick={() => openUserProfile()} className={style}>
      Manage account
    </button>
  ) : (
    <SignUpButton mode="modal" forceRedirectUrl="/settings">
      <button type="button" className={style}>
        Sign up free
      </button>
    </SignUpButton>
  );
}
