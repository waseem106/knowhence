import type { Metadata } from "next";
import type { ReactNode } from "react";
import AccountButtons from "@/app/_components/AccountButtons";
import ClearHistory from "@/app/_components/ClearHistory";
import ThemePicker from "@/app/_components/ThemePicker";
import { countQuestionsLeft } from "@/lib/rateLimit";
import { getVisitor } from "@/lib/visitor";

export const metadata: Metadata = { title: "Settings" };

function Setting({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 border-b py-5 last:border-b-0 md:flex-row md:items-center">
      <div>
        <h2 className="text-[1.0625rem] font-semibold">{title}</h2>
        <p className="text-[0.9375rem] text-muted-foreground">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export default async function SettingsPage() {
  const visitor = await getVisitor();
  const isSignedIn = !!visitor?.user;
  const [web, direct] = await Promise.all([
    countQuestionsLeft(visitor, "web"),
    countQuestionsLeft(visitor, "direct"),
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-5 py-8 md:px-9 md:py-12">
      <h1 className="text-4xl font-extrabold tracking-tight">Settings</h1>
      <div className="rounded-3xl border bg-card px-5 py-1 shadow-soft md:px-7">
        <Setting
          title="Theme"
          description="Choose how Knowhence looks on this device."
        >
          <ThemePicker />
        </Setting>
        <Setting
          title="Questions left today"
          description={
            isSignedIn
              ? "With web search, and answered directly by the AI."
              : "With web search, and answered directly. Sign up for more."
          }
        >
          <dl className="flex gap-8">
            {[
              { label: "Web search", ...web },
              { label: "Direct", ...direct },
            ].map(({ label, left, limit }) => (
              <div key={label}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-xl font-extrabold tracking-tight">
                  {left} of {limit}
                </dd>
              </div>
            ))}
          </dl>
        </Setting>
        <Setting
          title="Account"
          description={
            isSignedIn
              ? "Change your name, email or sign-in methods."
              : "Sign up to keep your history on every device."
          }
        >
          <AccountButtons />
        </Setting>
        <Setting
          title="Delete history"
          description="Removes every question and answer you have saved."
        >
          <ClearHistory label="Delete history" />
        </Setting>
      </div>
    </main>
  );
}
