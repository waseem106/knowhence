"use client";
import {
  SignInButton,
  SignUpButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";
import { Clock, House, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import Logo from "./Logo";
import RecentSearches from "./RecentSearches";

const links = [
  { title: "Home", icon: House, path: "/" },
  { title: "History", icon: Clock, path: "/history" },
  { title: "Settings", icon: SlidersHorizontal, path: "/settings" },
];

function NavLinks({ variant }: { variant: "side" | "tabs" }) {
  const path = usePathname();
  return links.map(({ title, icon: Icon, path: href }) => {
    const isActive = path === href;
    return (
      <li key={href} className={variant === "tabs" ? "flex-1" : undefined}>
        <Link
          href={href}
          aria-current={isActive ? "page" : undefined}
          className={cn(
            "flex items-center font-medium text-shell-muted hover:text-white",
            variant === "side"
              ? "min-h-12 gap-3 rounded-xl px-4"
              : "min-h-14 flex-col justify-center gap-1 text-xs",
            isActive && "font-semibold text-white",
            isActive &&
              variant === "side" &&
              "bg-linear-to-r from-[#5b3df0] to-[#7c5cff] shadow-[0_10px_28px_-12px_#7c5cff]"
          )}
        >
          <span
            className={cn(
              variant === "tabs" && "rounded-2xl px-4 py-1",
              variant === "tabs" && isActive && "bg-primary"
            )}
          >
            <Icon aria-hidden className="size-5" />
          </span>
          {title}
        </Link>
      </li>
    );
  });
}

function Account() {
  const { isLoaded, isSignedIn, user } = useUser();
  if (!isLoaded) return <div className="h-14" />;
  if (isSignedIn) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-shell-raised p-3">
        <UserButton />
        <span className="truncate text-sm font-semibold">
          {user.fullName || user.primaryEmailAddress?.emailAddress}
        </span>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2.5">
      <SignUpButton mode="modal">
        <button className="min-h-12 rounded-2xl bg-white font-bold text-shell hover:bg-white/90">
          Sign up free
        </button>
      </SignUpButton>
      <SignInButton mode="modal">
        <button className="min-h-12 rounded-2xl border border-white/30 font-semibold hover:bg-white/10">
          Sign in
        </button>
      </SignInButton>
    </div>
  );
}

function PhoneAccount() {
  const { isLoaded, isSignedIn } = useUser();
  if (!isLoaded) return null;
  if (isSignedIn) return <UserButton />;
  return (
    <SignInButton mode="modal">
      <button className="min-h-11 rounded-xl border border-white/30 px-4 text-sm font-semibold">
        Sign in
      </button>
    </SignInButton>
  );
}

/** A sidebar on large screens, and a top bar with tabs on phones. */
export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col gap-7 border-r border-white/6 bg-shell px-4 py-6 text-white [--logo:#8f78ff] md:flex">
        <Link href="/" className="px-3 text-2xl">
          <Logo />
        </Link>
        <nav aria-label="Main">
          <ul className="space-y-1.5">
            <NavLinks variant="side" />
          </ul>
        </nav>
        <RecentSearches />
        <div className="mt-auto">
          <Account />
        </div>
      </aside>

      <header className="flex min-h-16 items-center justify-between bg-shell px-5 text-white [--logo:#8f78ff] md:hidden">
        <Link href="/" className="text-xl">
          <Logo />
        </Link>
        <PhoneAccount />
      </header>

      <div className="relative flex min-w-0 flex-1 flex-col pb-24 md:pb-0">
        {children}
      </div>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 bg-shell pb-[env(safe-area-inset-bottom)] text-white md:hidden"
      >
        <ul className="flex px-3 py-2">
          <NavLinks variant="tabs" />
        </ul>
      </nav>
    </div>
  );
}
