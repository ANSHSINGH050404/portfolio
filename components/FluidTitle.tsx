"use client";

import { useEffect, useId, useRef } from "react";

export function FluidTitle({ children }: { children: string }) {
  const id = useId().replaceAll(":", "");
  const root = useRef<HTMLSpanElement>(null);
  const noise = useRef<SVGFETurbulenceElement>(null);
  const displacement = useRef<SVGFEDisplacementMapElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, previous = 0, elapsed = 0;
    let visible = false, heat = 0, target = 0;
    function render(now: number) {
      frame = requestAnimationFrame(render);
      if (now - previous < 33) return;
      elapsed += Math.min((now - previous) / 1000, 0.05);
      previous = now;
      heat += (target - heat) * 0.12;
      noise.current?.setAttribute("baseFrequency", `${0.009 + Math.sin(elapsed * .65) * .002} ${0.025 + Math.cos(elapsed * .48) * .006}`);
      displacement.current?.setAttribute("scale", String(3 + heat * 9 + Math.sin(elapsed * .9)));
    }
    function update() {
      cancelAnimationFrame(frame);
      if (motion.matches) { displacement.current?.setAttribute("scale", "0"); return; }
      if (visible && !document.hidden) { previous = performance.now(); frame = requestAnimationFrame(render); }
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    observer.observe(element);
    const enter = () => { target = 1; };
    const leave = () => { target = 0; };
    element.addEventListener("pointerenter", enter);
    element.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      element.removeEventListener("pointerenter", enter);
      element.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener("change", update);
    };
  }, []);

  return <span ref={root} className="fluid-title">
    <svg className="fluid-defs" aria-hidden width="0" height="0">
      <defs><filter id={id} x="-15%" y="-25%" width="130%" height="150%" colorInterpolationFilters="sRGB">
        <feTurbulence ref={noise} type="fractalNoise" baseFrequency=".009 .025" numOctaves="2" seed="7" result="flow" />
        <feDisplacementMap ref={displacement} in="SourceGraphic" in2="flow" scale="0" xChannelSelector="R" yChannelSelector="G" />
      </filter></defs>
    </svg>
    <span className="fluid-letters" style={{ filter: `url(#${id})` }}>{children}</span>
  </span>;
}
