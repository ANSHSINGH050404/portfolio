"use client";
import { useState, lazy, Suspense, type CSSProperties, type PointerEvent } from "react";
import { TypingRace } from "../components/TypingRace";
import { ProjectIndex } from "../components/ProjectIndex";
import { HeroKnot } from "../components/HeroKnot";
import { PortfolioExtras, NodusFeature } from "../components/PortfolioExtras";
import { Navbar } from "../components/Navbar";
import { FluidTitle } from "../components/FluidTitle";
import { AnimeCompanion } from "../components/AnimeCompanion";

import { ToastProvider } from "../components/Toast";
import { finishes, prism } from "../lib/knot";
import { useRaceBest, pace } from "../hooks/useRaceBest";
import { useCommandPaletteHotkey } from "../hooks/useCommandPaletteHotkey";
import { useTerminalHotkey } from "../hooks/useTerminalHotkey";
import { SITE, PROJECTS } from "../constants";
import { SoundProvider, useSound } from "../hooks/useSound";
import { useGlobalClickSound } from "../hooks/useGlobalClickSound";

const TYPE_RACE_PROJECT = PROJECTS.find((project) => project.title === "TypeRace");

const CommandPalette = lazy(() =>
  import("../components/CommandPalette").then((mod) => ({
    default: mod.CommandPalette,
  })),
);

const Terminal = lazy(() =>
  import("../components/Terminal").then((mod) => ({ default: mod.Terminal })),
);

function PortfolioInner() {
  const [cmdOpen, setCmdOpen] = useState(false);
  const [termOpen, setTermOpen] = useState(false);
  const [finish, setFinish] = useState(0);
  const best = useRaceBest();
  const unlocked = best >= pace;
  const { playSfx } = useSound();

  useCommandPaletteHotkey(cmdOpen, setCmdOpen);
  useTerminalHotkey(termOpen, setTermOpen);
  useGlobalClickSound();

  const playFooterHover = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse") {
      playSfx("droplet", { volume: 0.28 });
    }
  };

  return (
    <>
      <noscript>
        <style>{`
          .fi { opacity: 1 !important; transform: none !important; }
        `}</style>
      </noscript>

      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <div className="portfolio" style={{ "--accent": finishes[finish].accent } as CSSProperties}>
        <header>
          <Navbar onOpenCommand={() => setCmdOpen(true)} />
        </header>

        <main id="main">
          <div className="page-shell">
            <div className="site-content">
              <section id="about" className="hero-intro" aria-labelledby="hero-title">
                <div className="hero-copy">
                  <h1 id="hero-title" className="greeting">
                    <FluidTitle>{SITE.shortName}</FluidTitle>
                  </h1>
                  <p className="identity">Ansh Singh ? Noida, India</p>

                  <p className="hero-tagline">
                    Full-stack &amp; agentic AI engineer.
                  </p>

                  <p className="hero-summary">
                    I build tools that keep people in control, from local Markdown workspaces to browser agents and real-time games.
                  </p>

                  <div className="hero-actions">
                    <a className="hero-action primary" href="#projects">
                      Selected work
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M7 7 17 17M7 17h10V7" />
                      </svg>
                    </a>
                    <button type="button" className="hero-action secondary" onClick={() => setTermOpen(true)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="m4 5 7 7-7 7m9 0h8" />
                      </svg>
                      Terminal
                    </button>
                  </div>
                </div>
                <HeroKnot finish={finish} onFinish={setFinish} unlocked={unlocked} />
              </section>

              <div className="section-rule" aria-hidden />

              <section id="projects" aria-labelledby="highlights-heading">
                <h2 id="highlights-heading" className="section-heading">
                  Work
                </h2>
                <NodusFeature />
                {TYPE_RACE_PROJECT && (
                  <article className="featured-project-card">
                    <TypingRace best={best} onPrism={() => setFinish(prism)} />
                    <div className="featured-project-copy">
                      <p className="featured-project-kicker">
                        Multiplayer typing game
                      </p>
                      <h3>TypeRace</h3>
                      <p>
                        Warm up against the computer here, then send a friend a room link and race live.
                      </p>
                      <a
                        className="hero-action primary featured-project-cta"
                        href={`${TYPE_RACE_PROJECT.link}create`}
                        target="_blank"
                        rel="noreferrer"
                        data-hover
                      >
                        Race a friend
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M6 18 18 6M6 6h12v12" />
                        </svg>
                      </a>
                      <span className="featured-project-note">
                        {unlocked ? "Prism unlocked" : "Win a lap to unlock the Prism finish."}
                      </span>
                    </div>
                  </article>
                )}
                <ProjectIndex projects={PROJECTS.filter((p) => p !== TYPE_RACE_PROJECT)} />
              </section>

              <PortfolioExtras onFinish={setFinish} />
              <footer className="site-footer">
                <span>© 2026 {SITE.shortName}</span>
                <nav className="footer-links" aria-label="Social links">
                  <a href={SITE.socials.github} target="_blank" rel="noreferrer" data-sfx-cue onPointerEnter={playFooterHover}>GitHub</a>
                  <a href={SITE.socials.twitter} target="_blank" rel="noreferrer" data-sfx-cue onPointerEnter={playFooterHover}>X</a>
                  <a href={`mailto:${SITE.email}`} data-sfx-cue onPointerEnter={playFooterHover}>Email</a>
                  <a href="#main" data-sfx-cue onPointerEnter={playFooterHover}>Top</a>
                </nav>
              </footer>
            </div>
          </div>
        </main>
        <AnimeCompanion />

        {cmdOpen && (
          <Suspense fallback={null}>
            <CommandPalette
              open={cmdOpen}
              onOpenChange={setCmdOpen}
              onOpenTerminal={() => setTermOpen(true)}
            />
          </Suspense>
        )}
        {termOpen && (
          <Suspense fallback={null}>
            <Terminal open={termOpen} onClose={() => setTermOpen(false)} />
          </Suspense>
        )}
      </div>
    </>
  );
}

export default function Portfolio() {
  return (
    <ToastProvider>
      <SoundProvider>
        <PortfolioInner />
      </SoundProvider>
    </ToastProvider>
  );
}
