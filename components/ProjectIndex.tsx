"use client";

import Image from "next/image";
import { useState } from "react";
import { GITHUB_USER, type Project } from "../constants";
import { useSound } from "../hooks/useSound";
import { PulsePreview } from "./PulsePreview";

export function ProjectIndex({ projects }: { projects: Project[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const { playCue } = useSound();

  return (
    <ul className="project-list">
      {projects.map((p) => {
        const expanded = open === p.id;
        const [width, height] = p.preview.dimensions ?? [1600, 1000];
        return (
          <li key={p.id}>
            <div className="project-row">
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={`details-${p.id}`}
                onClick={() => {
                  setOpen(expanded ? null : p.id);
                  playCue(expanded ? "collapse" : "appear");
                }}
                data-sfx-cue
              >
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M1 8h14M8 1v14" />
                </svg>
                <span>{p.title}</span>
                <span className="project-subtitle">{p.subtitle}</span>
                <time dateTime={p.year}>{p.year}</time>
              </button>
              <a href={p.link} target="_blank" rel="noreferrer" aria-label={`Open ${p.title}`}>↗</a>
            </div>
            <div className="project-detail" id={`details-${p.id}`} inert={!expanded}>
              <div>
                <div className="project-inside">
                  {p.preview.demo === "pulse" && <PulsePreview />}
                  {p.preview.image && (
                    <a
                      className="project-shot"
                      href={p.link}
                      target="_blank"
                      rel="noreferrer"
                      onPointerMove={(event) => {
                        const el = event.currentTarget;
                        const bounds = el.getBoundingClientRect();
                        el.style.setProperty("--zoom-at", `${event.clientX - bounds.left}px ${event.clientY - bounds.top}px`);
                      }}
                    >
                      <Image
                        src={p.preview.image}
                        alt={p.preview.alt ?? `${p.title} preview`}
                        width={width}
                        height={height}
                        sizes="(max-width: 700px) 90vw, 400px"
                      />
                    </a>
                  )}
                  <div>
                    <p>{p.desc}</p>
                    <details className="engineering"><summary>Engineering decisions</summary><h4>The problem</h4><p>{p.problem}</p><h4>The approach</h4><p>{p.approach}</p><h4>The outcome</h4><p>{p.result}</p></details>
                    <p className="project-stack">{p.stack.join(" / ")}</p>
                    <a href={p.link} target="_blank" rel="noreferrer">{p.linkLabel ?? "Visit project"} ↗</a>
                    {p.repo && (
                      <a href={`https://github.com/${GITHUB_USER}/${p.repo}`} target="_blank" rel="noreferrer">Source ↗</a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
