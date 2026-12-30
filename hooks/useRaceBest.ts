import { useSyncExternalStore } from "react";

export const pace = 35;
const key = "ansh-lap-best";
let sessionBest = 0;

function readBest() {
  try {
    const saved = Number(localStorage.getItem(key));
    if (Number.isFinite(saved)) return Math.max(saved, sessionBest);
  } catch { /* Private browsing can block storage. */ }
  return sessionBest;
}

export function recordLap(wpm: number) {
  if (wpm <= readBest()) return;
  sessionBest = wpm;
  try {
    localStorage.setItem(key, String(wpm));
  } catch { /* The finish stays unlocked for this session. */ }
  window.dispatchEvent(new Event(key));
}

function subscribe(callback: () => void) {
  window.addEventListener(key, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(key, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useRaceBest() {
  return useSyncExternalStore(subscribe, readBest, () => 0);
}
