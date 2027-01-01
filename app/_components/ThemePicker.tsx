"use client";
import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { readTheme, saveTheme, type Theme, watchTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const options: { theme: Theme; label: string; icon: typeof Sun }[] = [
  { theme: "light", label: "Light", icon: Sun },
  { theme: "dark", label: "Dark", icon: Moon },
  { theme: "system", label: "Device", icon: Monitor },
];

export default function ThemePicker() {
  const current = useSyncExternalStore(watchTheme, readTheme, () => null);
  return (
    <div role="group" aria-label="Theme" className="flex flex-wrap gap-2.5">
      {options.map(({ theme, label, icon: Icon }) => {
        const isActive = current === theme;
        return (
          <button
            key={theme}
            type="button"
            aria-pressed={isActive}
            onClick={() => saveTheme(theme)}
            className={cn(
              "flex min-h-11 items-center gap-2 rounded-xl border bg-card px-4 text-[0.9375rem] font-semibold hover:border-primary",
              isActive && "border-primary bg-accent text-accent-foreground"
            )}
          >
            <Icon aria-hidden className="size-4.5" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
