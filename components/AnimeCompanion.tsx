"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { mountCat } from "../lib/catMotion";
import styles from "./AnimeCompanion.module.css";

const storageKey = "ansh-companion-hidden";
let sessionHidden = false;
function subscribe(callback: () => void) {
  window.addEventListener(storageKey, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(storageKey, callback);
    window.removeEventListener("storage", callback);
  };
}
function snapshot() {
  try { return localStorage.getItem(storageKey) === "1"; } catch { return sessionHidden; }
}

export function AnimeCompanion() {
  const root = useRef<HTMLDivElement>(null);
  const hidden = useSyncExternalStore(subscribe, snapshot, () => false);
  const [waving, setWaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const dispose = mountCat(root.current!);
    return () => { dispose(); if (timer.current) clearTimeout(timer.current); };
  }, []);

  function toggle() {
    const value = root.current?.dataset.hidden !== "true";
    sessionHidden = value;
    try { localStorage.setItem(storageKey, value ? "1" : "0"); } catch { /* Storage is optional. */ }
    window.dispatchEvent(new Event(storageKey));
    if (!value) window.dispatchEvent(new Event("ansh-cat-home"));
  }

  return <div ref={root} className={styles.companion} data-companion data-hidden={hidden || undefined}>
    <button
      type="button"
      className={styles.character}
      aria-label="Pet the cat"
      data-wave={waving}
      data-sfx-cue
      onClick={() => {
        window.dispatchEvent(new Event("ansh-cat-pet"));
        setWaving(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setWaving(false), 1600);
      }}
    >
      <span className={styles.hello} aria-hidden>{waving ? "Purr!" : ""}</span>
      <span className={styles.cornerHint} aria-hidden>Move your cursor. I’ll chase!</span>
      <span className={styles.heart} aria-hidden>?</span>
      <svg viewBox="0 0 120 90" fill="none" aria-hidden>
        <ellipse cx="59" cy="83" rx="39" ry="4" fill="#000" opacity=".2"/>
        <g className={styles.resting}>
          <ellipse cx="56" cy="61" rx="32" ry="21" fill="#e9e0cd" stroke="#73685e" strokeWidth="2"/>
          <path d="M40 76q-35-8-18-29" stroke="#b3a28d" strokeWidth="8" strokeLinecap="round"/>
          <path d="m68 44 1-19 14 10 14-9 2 20q13 25-15 27-22-2-16-29" fill="#eee5d5" stroke="#73685e" strokeWidth="2"/>
          <path d="m74 52 7 1m8 0 7-1m-15 7 4 2 3-2" stroke="#73685e" strokeWidth="2" strokeLinecap="round"/>
          <path d="m44 47 1 7m8-10v8" stroke="#b3a28d" strokeWidth="4" strokeLinecap="round"/>
        </g>
        <g className={styles.facing}>
          <g className={styles.body}>
            <path className={styles.tail} d="M30 53C8 56 4 37 12 28c5-6 12-2 8 3-9 13 4 13 13 12" fill="#ded5c4" stroke="#73685e" strokeWidth="2"/>
            <g className={styles.backLeg}><path d="m34 58-4 18q-8 4-6 7h16l10-24" fill="#bcb2a0" stroke="#73685e" strokeWidth="2" strokeLinejoin="round"/></g>
            <g className={styles.backFrontLeg}><path d="m74 59 3 19q-5 3-3 5h14l-1-25" fill="#bcb2a0" stroke="#73685e" strokeWidth="2" strokeLinejoin="round"/></g>
            <ellipse cx="56" cy="53" rx="32" ry="22" fill="#e9e0cd" stroke="#73685e" strokeWidth="2"/>
            <path d="m43 34 2 10m8-12 1 10m9-8-1 9" stroke="#b3a28d" strokeWidth="5" strokeLinecap="round"/>
            <g className={styles.frontLeg}><path d="m42 62-2 16q-8 1-7 5h16l8-20" fill="#f2ebdd" stroke="#73685e" strokeWidth="2" strokeLinejoin="round"/></g>
            <g className={styles.nearFrontLeg}><path d="m79 61 4 16q-6 2-5 6h15l-1-26" fill="#f2ebdd" stroke="#73685e" strokeWidth="2" strokeLinejoin="round"/></g>
            <g className={styles.head}>
            <path d="M69 42 66 14l18 12 17-11 4 28q10 25-17 28-27 0-25-20Z" fill="#eee5d5" stroke="#73685e" strokeWidth="2" strokeLinejoin="round"/>
            <path d="m71 22 2 15 8-7m12 0 7-8 1 15" fill="#dca6a4"/>
            <path d="m84 29 3 8m5-9-1 8" stroke="#b3a28d" strokeWidth="3" strokeLinecap="round"/>
            <g className={styles.eyes}>
              <ellipse cx="79" cy="46" rx="4" ry="5.5" fill="#72905e"/><ellipse cx="98" cy="46" rx="4" ry="5.5" fill="#72905e"/>
              <path d="M79 43v6m19-6v6" stroke="#303b2b" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="78" cy="44" r="1.2" fill="#fff"/><circle cx="97" cy="44" r="1.2" fill="#fff"/>
            </g>
            <path d="m86 53 3 2 3-2Z" fill="#b67d7b"/>
            <path d="M89 55v3m0 0q-4 4-7 0m7 0q4 4 7 0" stroke="#73685e" strokeWidth="1.2" strokeLinecap="round"/>
            <path d="m73 53-12-2m12 6-11 2m39-6 12-2m-12 6 11 2" stroke="#aa9785" strokeWidth="1.2" strokeLinecap="round"/>
            </g>
          </g>
        </g>
        <text className={styles.zzz} x="78" y="23" fill="#dce5d1" fontSize="14">z z Z</text>
      </svg>
    </button>
    <div className={styles.cushion} aria-hidden>
      <svg viewBox="0 0 100 30"><ellipse cx="50" cy="17" rx="45" ry="11" fill="#5c7056" stroke="#a0b58c" strokeWidth="2"/><ellipse cx="50" cy="14" rx="35" ry="6" fill="#7b946d"/></svg>
    </div>
    <div className={styles.controls}>
    {!hidden && <button type="button" onClick={() => window.dispatchEvent(new Event("ansh-cat-home"))} data-sfx-cue>Back to corner</button>}
    <button type="button" className={styles.toggle} onClick={toggle} data-sfx-cue>
      <span className={styles.hideLabel}>Hide companion</span>
      <span className={styles.showLabel}>Show companion</span>
    </button>
    </div>
  </div>;
}
