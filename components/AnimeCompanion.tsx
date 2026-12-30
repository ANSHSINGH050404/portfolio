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
    let x = innerWidth - 94, y = innerHeight - 130;
    let tx = x, ty = y, eyeX = 0, eyeY = 0, frame = 0, last = 0;
    let following = false;
    let velocity = 0;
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
      const dx = tx - x, dy = ty - y;
      const distance = Math.hypot(dx, dy);
      // Accelerate out of the corner, then ease to a stop beside the cursor.
      const desiredSpeed = Math.min(230, distance * 5);
      velocity += (desiredSpeed - velocity) * (1 - Math.exp(-8 * dt));
      const step = Math.min(distance, velocity * dt);
      if (distance > 1) {
        x += dx / distance * step;
        y += dy / distance * step;
      }
      el.dataset.running = String(Math.hypot(tx - x, ty - y) > 3);
      if (Math.abs(dx) > 5) el.style.setProperty("--facing", dx < 0 ? "-1" : "1");
      draw();
      if (Math.abs(x - tx) + Math.abs(y - ty) > 1) frame = requestAnimationFrame(animate);
      else { velocity = 0; el.dataset.running = "false"; }
    }
    function move(e: PointerEvent) {
      if (!pointer.matches || e.pointerType !== "mouse" || motion.matches || document.hidden) return;
      if (e.target instanceof Element && e.target.closest("[data-companion]")) return;
      // Run to just below the cursor so the cat never covers its click target.
      tx = clamp(e.clientX - 40, 8, innerWidth - 92);
      ty = clamp(e.clientY + 14, 72, innerHeight - 120);
      eyeX = clamp((e.clientX - x - 40) / 80, -2.5, 2.5);
      eyeY = clamp((e.clientY - y - 45) / 80, -1.5, 1.5);
      following = true;
      el.dataset.chasing = "true";
      if (!frame && el.dataset.hidden !== "true") { last = performance.now(); frame = requestAnimationFrame(animate); }
    }
    function reset() {
      cancelAnimationFrame(frame); frame = 0; velocity = 0; el.dataset.running = "false";
      if (!following || !pointer.matches || motion.matches) {
        x = tx = innerWidth - 94; y = ty = innerHeight - 130;
      }
      x = clamp(x, 8, innerWidth - 92); y = clamp(y, 72, innerHeight - 120);
      draw();
    }
    function home() {
      following = false;
      el.dataset.chasing = "false";
      reset();
    }
    function visibility() { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } }
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener("pointermove", move, { passive: true, signal });
    window.addEventListener("resize", reset, { passive: true, signal });
    document.addEventListener("visibilitychange", visibility, { signal });
    motion.addEventListener("change", reset, { signal });
    pointer.addEventListener("change", reset, { signal });
    window.addEventListener("ansh-cat-home", home, { signal });
    reset();
    return () => { controller.abort(); cancelAnimationFrame(frame); if (timer.current) clearTimeout(timer.current); };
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
        setWaving(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setWaving(false), 1600);
      }}
    >
      <span className={styles.hello} aria-hidden>{waving ? "Purr!" : ""}</span>
      <span className={styles.cornerHint} aria-hidden>Move your cursor. I’ll chase!</span>
      <svg viewBox="0 0 120 90" fill="none" aria-hidden>
        <ellipse cx="59" cy="83" rx="39" ry="4" fill="#000" opacity=".2"/>
        <g className={styles.facing}>
          <g className={styles.body}>
            <path className={styles.tail} d="M30 53C8 56 4 37 12 28c5-6 12-2 8 3-9 13 4 13 13 12" fill="#ded5c4" stroke="#73685e" strokeWidth="2"/>
            <g className={styles.backLeg}><path d="m34 58-4 18q-8 4-6 7h16l10-24" fill="#bcb2a0" stroke="#73685e" strokeWidth="2" strokeLinejoin="round"/></g>
            <g className={styles.backFrontLeg}><path d="m74 59 3 19q-5 3-3 5h14l-1-25" fill="#bcb2a0" stroke="#73685e" strokeWidth="2" strokeLinejoin="round"/></g>
            <ellipse cx="56" cy="53" rx="32" ry="22" fill="#e9e0cd" stroke="#73685e" strokeWidth="2"/>
            <path d="m43 34 2 10m8-12 1 10m9-8-1 9" stroke="#b3a28d" strokeWidth="5" strokeLinecap="round"/>
            <g className={styles.frontLeg}><path d="m42 62-2 16q-8 1-7 5h16l8-20" fill="#f2ebdd" stroke="#73685e" strokeWidth="2" strokeLinejoin="round"/></g>
            <g className={styles.nearFrontLeg}><path d="m79 61 4 16q-6 2-5 6h15l-1-26" fill="#f2ebdd" stroke="#73685e" strokeWidth="2" strokeLinejoin="round"/></g>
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
      </svg>
    </button>
    <div className={styles.controls}>
    {!hidden && <button type="button" onClick={() => window.dispatchEvent(new Event("ansh-cat-home"))} data-sfx-cue>Back to corner</button>}
    <button type="button" className={styles.toggle} onClick={toggle} data-sfx-cue>
      <span className={styles.hideLabel}>Hide companion</span>
      <span className={styles.showLabel}>Show companion</span>
    </button>
    </div>
  </div>;
}

