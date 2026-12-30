"use client";

import { useEffect, useRef, useState } from "react";
import { SITE, GITHUB_USER } from "../constants";
import { PRWall } from "./PRWall";

const notes = ["Systems", "Architecture", "API design", "Recovery", "Local files", "Markdown", "Search", "Connections"];
export function NodusFeature() {
  const [selected, setSelected] = useState(0);
  return <article className="nodus-feature">
    <div>
      <p className="quiet-label">Native software, personal knowledge</p>
      <h3>Nodus</h3>
      <p>Your notes are yours. A Rust workspace that connects plain Markdown files through WikiLinks and a navigable graph.</p>
      <p className="project-stack">Rust / GPUI / Local files</p>
      <a className="hero-action primary" href="https://nodus-pi-sand.vercel.app/" target="_blank" rel="noreferrer">Explore Nodus ↗</a>
    </div>
    <div className="graph-demo">
      <p>Explore a sample workspace</p>
      <svg viewBox="0 0 360 260" aria-hidden>
        {notes.map((_, i) => { const a = i * Math.PI / 4; return <line key={i} x1="180" y1="130" x2={180 + 105 * Math.cos(a)} y2={130 + 90 * Math.sin(a)} stroke={selected === i ? "var(--accent)" : "#373d34"} />; })}
        <circle cx="180" cy="130" r="17" fill="var(--accent)" />
      </svg>
      {notes.map((name, i) => <button type="button" key={name} style={{ left: `${50 + 33 * Math.cos(i * Math.PI / 4)}%`, top: `${48 + 29 * Math.sin(i * Math.PI / 4)}%` }} aria-pressed={selected === i} onClick={() => setSelected(i)}>{name}</button>)}
      <output>{notes[selected]} connects to the workspace.</output>
    </div>
  </article>;
}

export function PortfolioExtras({ onFinish }: { onFinish: (i: number) => void }) {
  const artwork = useRef<SVGSVGElement>(null);
  const [name, setName] = useState("");
  const [ascii, setAscii] = useState(false);
  const [time, setTime] = useState("");
  const [copied, setCopied] = useState(false);
  const [flow, setFlow] = useState<string[]>(["Open page"]);
  const [ran, setRan] = useState(false);
  useEffect(() => {
    const tick = () => setTime(new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }).format(new Date()));
    const hour = new Date().getHours();
    document.documentElement.dataset.lighting = hour >= 7 && hour < 19 ? "day" : "night";
    const magnetic = (e: PointerEvent) => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || e.pointerType !== "mouse") return;
      document.querySelectorAll<HTMLElement>(".hero-action").forEach(el => {
        const b = el.getBoundingClientRect();
        const x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
        el.style.translate = Math.abs(x) < b.width / 2 + 12 && Math.abs(y) < b.height / 2 + 12 ? `${x * .07}px ${y * .12}px` : "";
      });
    };
    window.addEventListener("pointermove", magnetic, { passive: true });
    tick(); const timer = setInterval(tick, 60000);
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
      if (e.shiftKey && e.key.toLowerCase() === "x") setAscii(v => !v);
      if (e.shiftKey && e.key.toLowerCase() === "p") onFinish(4);
    };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("pointermove", magnetic); clearInterval(timer); window.removeEventListener("keydown", key); };
  }, [onFinish]);
  useEffect(() => { document.documentElement.dataset.ascii = String(ascii); return () => { delete document.documentElement.dataset.ascii; }; }, [ascii]);
  const seed = [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 1);
  return <>
    <section className="extras-section" aria-labelledby="lab-title">
      <h2 id="lab-title" className="section-heading">Small experiments</h2>
      <div className="experiment-grid">
        <article><h3>A workflow in three steps</h3><p>A small browser workflow sketch inspired by Browseflow. Build a sequence, then preview its steps.</p>
          <div className="flow-nodes">{flow.map((step, i) => <span key={i}>{ran ? "✓ " : ""}{step}</span>)}</div>
          <div className="experiment-actions">{["Extract text", "Summarize"].map(step => <button type="button" key={step} disabled={flow.includes(step)} onClick={() => { setFlow([...flow, step]); setRan(false); }}>+ {step}</button>)}
          <button type="button" onClick={() => setRan(true)}>Preview sequence</button><button type="button" onClick={() => {setFlow(["Open page"]);setRan(false);}}>Reset</button></div>
          <p role="status">{ran ? "Sequence preview complete. This sketch does not access a browser or AI service." : "Add steps to build your sequence."}</p>
        </article>
        <article><h3>A signature of your own</h3><p>Each name creates a different arrangement of curves.</p>
          <label htmlFor="art-name">Your name</label><input id="art-name" value={name} maxLength={40} onChange={e => setName(e.target.value)} placeholder="Try your name" />
          <svg ref={artwork} xmlns="http://www.w3.org/2000/svg" className="name-art" viewBox="0 0 320 145" role="img" aria-label={`Generative artwork for ${name || "a visitor"}`}>
            {Array.from({length: 16}, (_, i) => <ellipse key={i} cx="160" cy="72" rx={32 + ((seed + i * 17) % 102)} ry={14 + ((seed + i * 7) % 51)} transform={`rotate(${(seed % 180) + i * 11} 160 72)`} fill="none" stroke="var(--accent)" strokeOpacity=".5" strokeWidth=".7" />)}
          </svg>
          <button type="button" onClick={() => {
            if (!artwork.current) return;
            const copy = artwork.current.cloneNode(true) as SVGSVGElement;
            copy.querySelectorAll("ellipse").forEach(el => el.setAttribute("stroke", "#b6ce8a"));
            const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], {type:"image/svg+xml"}));
            const link = document.createElement("a");link.href=url;link.download="your-signature.svg";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
          }}>Save artwork</button>{" "}
          <button type="button" onClick={() => setAscii(v => !v)} aria-pressed={ascii}>ASCII mode</button>
          <p className="quiet-label">Keyboard secrets · Shift X for ASCII · Shift P for Prism ? Shift G for particles</p>
        </article>
      </div>
    </section>
    <section className="extras-section"><h2 className="section-heading">Built in the open</h2><p>I contribute fixes and features to tools I use. Review the changes, conversations and merge status on GitHub.</p><a href={`https://github.com/pulls?q=author:${GITHUB_USER}+-user:${GITHUB_USER}`} target="_blank" rel="noreferrer">Explore upstream contributions ↗</a><PRWall /></section>
    <section id="contact" className="contact-finale">
      <p className="quiet-label">Noida, India {time && `· ${time}`}</p>
      <h2>What shall we build?</h2>
      <p>I work across native software, web products and AI systems. Tell me what you’re working on.</p>
      <div className="experiment-actions"><a className="hero-action primary" href={`mailto:${SITE.email}`}>Start a conversation ↗</a><button type="button" onClick={async () => {try {await navigator.clipboard.writeText(SITE.email);setCopied(true);} catch {setCopied(false);}}}>{copied ? "Email copied" : "Copy email"}</button><a href={SITE.resumePath}>Read my resume ↗</a></div>
      <p role="status">{copied ? SITE.email : ""}</p>
    </section>
  </>;
}
