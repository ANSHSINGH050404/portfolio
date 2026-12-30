"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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
    const el = root.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 701px)");
    let x = innerWidth - 94, y = innerHeight - 160;
    let tx = x, ty = y, eyeX = 0, eyeY = 0, frame = 0, last = 0;
    let following = false;
    const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
    const draw = () => {
      el.style.setProperty("--pet-x", x + "px");
      el.style.setProperty("--pet-y", y + "px");
      el.style.setProperty("--eye-x", eyeX + "px");
      el.style.setProperty("--eye-y", eyeY + "px");
    };
    function animate(now: number) {
      frame = 0;
      const dt = Math.min((now - last) / 1000, .05);
      last = now;
      const weight = 1 - Math.exp(-7 * dt);
      x += (tx - x) * weight;
      y += (ty - y) * weight;
      draw();
      if (Math.abs(x - tx) + Math.abs(y - ty) > .3) frame = requestAnimationFrame(animate);
    }
    function move(e: PointerEvent) {
      if (!pointer.matches || e.pointerType !== "mouse" || motion.matches || document.hidden) return;
      // Leave space beside the pointer, then switch sides at the viewport edge.
      tx = clamp(e.clientX + (e.clientX > innerWidth - 150 ? -104 : 34), 8, innerWidth - 92);
      ty = clamp(e.clientY + 30, 72, innerHeight - 150);
      eyeX = clamp((e.clientX - x - 40) / 80, -2.5, 2.5);
      eyeY = clamp((e.clientY - y - 45) / 80, -1.5, 1.5);
      if (e.target instanceof Element && e.target.closest("[data-companion]")) return;
      following = true;
      if (!frame && el.dataset.hidden !== "true") { last = performance.now(); frame = requestAnimationFrame(animate); }
    }
    function reset() {
      cancelAnimationFrame(frame); frame = 0;
      if (!following || !pointer.matches || motion.matches) {
        x = tx = innerWidth - 94; y = ty = innerHeight - 160;
      }
      x = clamp(x, 8, innerWidth - 92); y = clamp(y, 72, innerHeight - 150);
      draw();
    }
    function visibility() { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } }
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener("pointermove", move, { passive: true, signal });
    window.addEventListener("resize", reset, { passive: true, signal });
    document.addEventListener("visibilitychange", visibility, { signal });
    motion.addEventListener("change", reset, { signal });
    pointer.addEventListener("change", reset, { signal });
    reset();
    return () => { controller.abort(); cancelAnimationFrame(frame); if (timer.current) clearTimeout(timer.current); };
  }, []);

  function toggle() {
    const value = root.current?.dataset.hidden !== "true";
    sessionHidden = value;
    try { localStorage.setItem(storageKey, value ? "1" : "0"); } catch { /* Storage is optional. */ }
    window.dispatchEvent(new Event(storageKey));
  }

  return <div ref={root} className={styles.companion} data-companion data-hidden={hidden || undefined}>
    <button
      type="button"
      className={styles.character}
      aria-label="Wave to the anime companion"
      data-wave={waving}
      data-sfx-cue
      onClick={() => {
        setWaving(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setWaving(false), 1600);
      }}
    >
      <span className={styles.hello} aria-hidden>{waving ? "Hi there!" : ""}</span>
      <svg viewBox="0 0 100 140" fill="none" aria-hidden>
        <ellipse cx="50" cy="133" rx="25" ry="4" fill="#000" opacity=".25"/>
        <g className={styles.body}>
          <path d="M35 110 33 128q3 6 10 1l4-19m8 0 3 18q6 6 10-1l-4-18" fill="#ebe5df" stroke="#393540" strokeWidth="2"/>
          <path d="M32 126q-4 0-5 6h17v-5m14 0v5h16q-2-7-7-7" fill="#484652" stroke="#292834" strokeWidth="2"/>
          <path d="M26 59Q12 87 23 108l10-6h34l10 6q12-28-3-47" fill="#bbc1cf" stroke="#444450" strokeWidth="2"/>
          <path d="M33 76 25 107q25 11 50 0L66 76" fill="#343640" stroke="#20232c" strokeWidth="2"/>
          <path d="M32 76q18 17 36 0l-4-7H37Z" fill="#535763"/>
          <path d="M46 82v12m9-12v12" stroke="#c0c3c5" strokeWidth="1.5" strokeLinecap="round"/>
          <path d="M40 98v8h22v-8" stroke="#626876" strokeWidth="1.5"/>
          <path d="m29 82-9 17q-1 7 5 6l9-13" fill="#343640" stroke="#20232c" strokeWidth="2"/>
          <path d="M20 100q-4 7 2 9t6-7" fill="#f4d6cd" stroke="#8c737d" strokeWidth="1.5"/>
          <g className={styles.arm}>
            <path d="m67 82 7 17q4 6 9 1l-8-22" fill="#343640" stroke="#20232c" strokeWidth="2"/>
            <path d="M76 81q-4-3-2-5l2-1-2-6q1-3 3 0l2 4q1-8 3-7l1 8q4-5 5-2l-3 8q-4 6-9 1" fill="#f4d6cd" stroke="#8c737d" strokeWidth="1.5" strokeLinejoin="round"/>
          </g>
          <path d="M25 35 21 9Q36 11 42 24m17 0Q67 10 80 9l-4 30" fill="#d6dbe5" stroke="#444450" strokeWidth="2.2" strokeLinejoin="round"/>
          <path d="m26 17 3 18 9-9m26 0 9-9-1 18" fill="#dcadc1"/>
          <path d="M23 48Q17 22 48 21q35-2 31 29l-5 24H27Z" fill="#d6dbe5" stroke="#444450" strokeWidth="2"/>
          <path d="M29 43q-2 29 21 31 24-1 22-31" fill="#f8dfd6" stroke="#aa8f96" strokeWidth="1.5"/>
          <path d="M26 49q4-8 4-16 1 15 11 18l1-12q5 10 15 12l-3-14q10 15 21 14-2-29-25-27-24-1-24 25" fill="#e3e7ef" stroke="#62616f" strokeWidth="1.4" strokeLinejoin="round"/>
          <path d="M26 47 23 78l11-6-3-24m43-1 5 31-12-6 3-24" fill="#d6dbe5" stroke="#62616f" strokeWidth="1.4"/>
          <g className={styles.eyes}>
            <ellipse cx="39" cy="55" rx="5" ry="6.5" fill="#394c40"/>
            <ellipse cx="62" cy="55" rx="5" ry="6.5" fill="#394c40"/>
            <g className={styles.pupils}>
              <ellipse cx="39" cy="56" rx="3.3" ry="4.8" fill="#b6ce8a"/>
              <ellipse cx="62" cy="56" rx="3.3" ry="4.8" fill="#b6ce8a"/>
              <path d="M39 53v5m23-5v5" stroke="#344538" strokeWidth="1.6"/>
              <circle cx="37.8" cy="53.2" r="1.7" fill="white"/><circle cx="60.8" cy="53.2" r="1.7" fill="white"/>
            </g>
            <path d="m33 49 4-1m21 0 6 1" stroke="#43414c" strokeWidth="2" strokeLinecap="round"/>
          </g>
          <ellipse cx="33" cy="62" rx="4" ry="2" fill="#ecadb7" opacity=".65"/><ellipse cx="68" cy="62" rx="4" ry="2" fill="#ecadb7" opacity=".65"/>
          <path d="m47 65 3 2 4-2" stroke="#a77d83" strokeWidth="1.5" strokeLinecap="round"/>
          <path d="m71 34 5 5-5 5-5-5Z" fill="#b6ce8a" stroke="#70805b"/>
        </g>
      </svg>
    </button>
    <button type="button" className={styles.toggle} onClick={toggle} data-sfx-cue>
      <span className={styles.hideLabel}>Hide companion</span>
      <span className={styles.showLabel}>Show companion</span>
    </button>
  </div>;
}
