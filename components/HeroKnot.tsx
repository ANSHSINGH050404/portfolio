"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useSound } from "../hooks/useSound";
import { finishes, forms, prism } from "../lib/knot";
import { mountKnot } from "../lib/knotPlayer";

type KnotProps = {
  finish: number;
  onFinish: (index: number) => void;
  unlocked: boolean;
};

export function HeroKnot({ finish, onFinish, unlocked }: KnotProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const player = useRef<ReturnType<typeof mountKnot> | null>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [form, setForm] = useState(0);
  const { playSfx } = useSound();

  useEffect(() => {
    const instance = mountKnot(canvas.current!, handle.current!, setReady, setPaused);
    player.current = instance;
    return () => {
      instance.destroy();
      player.current = null;
    };
  }, []);

  useEffect(() => {
    player.current?.recolor(finish);
  }, [finish]);

  function reshape() {
    if (!player.current) return;
    setForm(player.current.reshape());
    playSfx("sparkle");
  }

  function rotate(event: KeyboardEvent) {
    const x = Number(event.key === "ArrowLeft") - Number(event.key === "ArrowRight");
    const y = Number(event.key === "ArrowUp") - Number(event.key === "ArrowDown");
    if (!x && !y) return;
    event.preventDefault();
    player.current?.rotate(x * 0.18, y * 0.18);
  }

  return (
    <div className="knot-player" data-prism={finish === prism}>
      <button
        ref={handle}
        type="button"
        disabled={!ready}
        className="knot-handle"
        aria-label={ready ? `Drag to spin ${forms[form]}, or use arrow keys. Activate to change shape.` : "Trefoil sculpture"}
        onClick={(event) => {
          if (event.detail === 0 || !player.current?.wasDragged()) reshape();
        }}
        onKeyDown={rotate}
        data-sfx-cue
      >
        <canvas ref={canvas} className="hero-knot" width={1} height={1} aria-hidden />
        {ready && <span className="knot-hint" aria-hidden>Drag to spin</span>}
      </button>
      {ready && (
        <div className="knot-controls" role="group" aria-label="Sculpture controls">
          <button
            type="button"
            className="form-switch"
            onClick={reshape}
            title="Change shape"
            aria-label={`${forms[form]}. Change shape`}
            data-sfx-cue
          >
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3.2-1.3 4.5-3M14 9c1.7-2.4 3-3 5-3h2m-3-3 3 3-3 3" />
            </svg>
            <span aria-live="polite">{forms[form]}</span>
          </button>
          <div className="finishes" role="group" aria-label="Finish">
            {finishes.map(({ name, accent }, index) => index === prism && !unlocked ? (
              <a
                key={name}
                href="#race"
                title="Win a typing race to unlock Prism"
                aria-label="Win a typing race to unlock Prism"
              >
                <svg viewBox="0 0 20 20" aria-hidden>
                  <rect x="4" y="9" width="12" height="9" rx="2"/>
                  <path d="M6.5 9V6a3.5 3.5 0 0 1 7 0v3M10 13v1"/>
                </svg>
              </a>
            ) : (
              <button
                type="button"
                key={name}
                title={name}
                aria-label={name}
                aria-pressed={index === finish}
                onClick={() => {
                  onFinish(index);
                  playSfx("bell", { volume: 0.6 });
                }}
                data-sfx-cue
              >
                <span className={index === prism ? "prism" : ""} style={{ backgroundColor: accent }} />
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label={paused ? "Play sculpture" : "Pause sculpture"}
            title={paused ? "Play" : "Pause"}
            onClick={() => player.current?.pause(!paused)}
          >
            <svg viewBox="0 0 24 24" aria-hidden>
              {paused ? <path d="M6 4v16l13-8Z" /> : <path d="M8 5v14m8-14v14" strokeWidth="3" />}
            </svg>
          </button>
          <button type="button" aria-label="Save sculpture as PNG" title="Save PNG" onClick={() => player.current?.save()}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
