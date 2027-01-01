export const themes = ["light", "dark", "system"] as const;
export type Theme = (typeof themes)[number];

const STORAGE_KEY = "theme";

/** Runs before the page is drawn, so a dark page never flashes white. */
export const themeScript = `(()=>{try{const t=localStorage.getItem("${STORAGE_KEY}");const d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch{}})()`;

const listeners = new Set<() => void>();

export function readTheme(): Theme {
  const saved = localStorage.getItem(STORAGE_KEY);
  return themes.find((theme) => theme === saved) ?? "system";
}

function applyTheme() {
  const theme = readTheme();
  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", isDark);
}

export function saveTheme(theme: Theme) {
  localStorage.setItem(STORAGE_KEY, theme);
  applyTheme();
  listeners.forEach((listener) => listener());
}

/** Calls back when the theme changes here, in another tab or on the device. */
export function watchTheme(onChange: () => void) {
  const update = () => {
    applyTheme();
    onChange();
  };
  const device = matchMedia("(prefers-color-scheme: dark)");
  listeners.add(onChange);
  window.addEventListener("storage", update);
  device.addEventListener("change", update);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", update);
    device.removeEventListener("change", update);
  };
}
