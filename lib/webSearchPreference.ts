import { useSyncExternalStore } from "react";

const STORAGE_KEY = "web-search";
/** On at first, because sources are what this app is about. */
const DEFAULT = true;

const listeners = new Set<() => void>();

function read() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === null ? DEFAULT : saved === "on";
}

function watch(onChange: () => void) {
  listeners.add(onChange);
  // Another tab changed it.
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function saveWebSearch(isOn: boolean) {
  localStorage.setItem(STORAGE_KEY, isOn ? "on" : "off");
  listeners.forEach((listener) => listener());
}

/** Whether questions search the web. Remembered in this browser. */
export const useWebSearch = () =>
  useSyncExternalStore(watch, read, () => DEFAULT);
