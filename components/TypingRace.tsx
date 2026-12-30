"use client";

import { useEffect, useRef, useState } from "react";
import { useSound } from "../hooks/useSound";
import { pace, recordLap } from "../hooks/useRaceBest";
import styles from "./TypingRace.module.css";

const laps = ["drive into the sunset", "race the evening sky", "take the scenic route", "chase the last light"];

function Racer({ progress, cpu }: { progress: number; cpu?: boolean }) {
  return (
    <svg
      viewBox="0 0 36 14"
      className={cpu ? styles.cpu : styles.player}
      style={{ left: `${3 + 80 * progress}%` }}
      shapeRendering="crispEdges"
    >
      <path fill="#0a0919" d="M1 11h35v2H1zM2 4h7l4-4h10l5 5h6v2h2v5H1V7h1z" />
      <path fill="currentColor" d="M1 4h8l4-3h10l5 4 6 1v2h1v3H2V8H1zM0 2h6v1H0z"/>
      <path fill="#241c41" d="M10 5l4-3h4v3zm10 0V2h2l4 3zM0 9h33v2H0z" />
      <path fill="#fff" d="M26 6h6v1h-6zm6 1h3v2h-3zM10 6h10v1H10z"/>
      <path fill="#ff565f" d="M0 6h5v2H0z"/>
      {[8, 27].map(x => (
        <g key={x} transform={`translate(${x} 11)`}>
          <path fill="#0b0a1c" d="M-3-2h1v-1h4v1h1v4H2v1h-4V2h-1z"/>
          <path fill="#b8b5ce" d="M-1-1h2v2h-2z"/>
        </g>
      ))}
    </svg>
  );
}

export function TypingRace({ best, onPrism }: { best: number; onPrism: () => void }) {
  const { playSfx } = useSound();
  const [lap, setLap] = useState(0);
  const [armed, setArmed] = useState(false);
  const [typed, setTyped] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const start = useRef<number | null>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const phrase = laps[lap];
  const done = typed === phrase;
  const running = armed && (typed.length > 0 || elapsed > 0) && !done;
  const mistake = !phrase.startsWith(typed);
  const prefix = mistake ? [...typed].findIndex((letter, i) => letter !== phrase[i]) : typed.length;
  // The first letter starts the clock. One standard word is five characters.
  const distance = (phrase.length - 1) * 12000;
  const cpuTime = distance / pace;
  const speed = Math.floor(distance / Math.max(elapsed, 1));

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      if (start.current === null) return;
      const time = performance.now() - start.current;
      setElapsed(time);
      if (time >= cpuTime) window.clearInterval(timer);
    }, 80);
    return () => window.clearInterval(timer);
  }, [running, cpuTime]);

  useEffect(() => {
    if (done) retry.current?.focus({ preventScroll: true });
  }, [done]);

  function reset(play: boolean) {
    if (done) setLap((lap + 1) % laps.length);
    setArmed(play);
    start.current = null;
    setTyped("");
    setElapsed(0);
    if (play) playSfx("ready");
  }

  function type(value: string) {
    const now = performance.now();
    if (start.current === null) {
      start.current = now;
      setElapsed(1);
    }
    setTyped(value);
    if (value !== phrase) {
      playSfx(phrase.startsWith(value) ? "press" : "error", { volume: 0.45 });
      return;
    }
    const ms = now - start.current;
    start.current = null;
    setElapsed(ms);
    playSfx(ms <= cpuTime ? "success" : "chime");
    recordLap(Math.floor(distance / Math.max(ms, 1)));
  }

  return (
    <div className={styles.game} id="race" role="group" aria-label="TypeRace practice lap" data-sfx-cue>
      <div className={styles.track} aria-hidden>
        <Racer progress={Math.min(1, elapsed / cpuTime)} cpu />
        <Racer progress={prefix / phrase.length} />
      </div>
      <div className={styles.console}>
        <div className={styles.status} role="status">
          {done ? (
            <>
              <strong>{elapsed <= cpuTime ? "You win!" : "CPU wins"}</strong>
              <span>{speed} WPM · Best {best}</span>
            </>
          ) : (
            <>
              <span className={styles.you}>You</span>
              <span className={styles.rival}>CPU · {pace} WPM</span>
            </>
          )}
        </div>
        {armed && !done ? (
          <>
            <div className={styles.entry} data-error={mistake}>
              <span aria-hidden><span style={{ visibility: "hidden" }}>{phrase.slice(0, typed.length)}</span>{phrase.slice(typed.length)}</span>
              <input
                autoFocus
                value={typed}
                aria-label={`Type this line to race: ${phrase}`}
                aria-invalid={mistake}
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={phrase.length}
                onPaste={e => e.preventDefault()}
                onDrop={e => e.preventDefault()}
                onChange={e => type(e.target.value.toLowerCase())}
                onKeyDown={e => { if (e.key === "Escape") reset(false); }}
              />
            </div>
            <div className={styles.hint}>
              <span>{mistake ? `Key ${prefix + 1} should be ${phrase[prefix] === " " ? "space" : "“" + phrase[prefix] + "”"}` : running ? "Keep typing…" : "Type the line to start"}</span>
              <button type="button" onClick={() => reset(false)}>Reset</button>
            </div>
          </>
        ) : (
          <div className={styles.actions}>
            <button type="button" ref={retry} className={styles.start} onClick={() => reset(true)}>
              <svg width="13" height="13" viewBox="0 0 13 13" fill="currentColor" aria-hidden><path d="M2 1v11l10-5.5z"/></svg>
              {done ? "Race again" : "Race the CPU"}
            </button>
            {best >= pace && (
              <a href="#about" className={styles.start} onClick={onPrism}>Try Prism ↑</a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
