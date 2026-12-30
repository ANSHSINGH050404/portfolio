export function mountCat(root: HTMLDivElement) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 701px)");
  let x = innerWidth - 94, y = innerHeight - 130;
  let tx = x, ty = y, speed = 0, frame = 0, last = 0;
  let touched = performance.now(), launch = 0, arrival = 0;
  let running = false, returning = false, approached = false;
  const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
  const pose = (state: string) => { root.dataset.pose = state; };
  function draw() {
    root.style.setProperty("--pet-x", x + "px");
    root.style.setProperty("--pet-y", y + "px");
  }
  function animate(now: number) {
    frame = 0;
    if (document.hidden || root.dataset.hidden === "true") { stop(); return; }
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    if (now < launch) { frame = requestAnimationFrame(animate); return; }
    const dx = tx - x, dy = ty - y, distance = Math.hypot(dx, dy);
    const targetSpeed = Math.min(245, distance * 5);
    speed += (targetSpeed - speed) * (1 - Math.exp(-9 * dt));
    const step = Math.min(distance, speed * dt);
    if (distance > 1) { x += dx / distance * step; y += dy / distance * step; }
    root.style.setProperty("--stride", (0.58 - Math.min(speed, 245) / 245 * .34) + "s");
    root.style.setProperty("--lean", clamp(dx / Math.max(distance, 1) * speed / 55, -4, 4) + "deg");
    if (Math.abs(dx) > 6) root.style.setProperty("--facing", dx < 0 ? "-1" : "1");
    const remaining = Math.hypot(tx - x, ty - y);
    pose(remaining < 55 ? "brake" : "run");
    root.dataset.running = "true";
    draw();
    if (remaining > 1) frame = requestAnimationFrame(animate);
    else {
      stop();
      if (returning) { returning = false; pose("sit"); }
      else { pose("pounce"); arrival = now; }
    }
  }
  function stop() {
    cancelAnimationFrame(frame); frame = 0; speed = 0;
    root.dataset.running = "false"; running = false;
  }
  function go() {
    if (motion.matches || !desktop.matches || root.dataset.hidden === "true") return;
    const distance = Math.hypot(tx - x, ty - y);
    if (distance < 8) return;
    if (!running) {
      running = true;
      launch = performance.now() + (distance > 240 ? 220 : 0);
      pose(distance > 240 ? "crouch" : "run");
    }
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(animate); }
  }
  function park(instant = false) {
    tx = innerWidth - 94; ty = innerHeight - 130;
    returning = true;
    root.dataset.chasing = "false";
    if (instant || !desktop.matches || motion.matches) { stop(); x = tx; y = ty; draw(); pose("sit"); returning = false; }
    else go();
  }
  function target(e: PointerEvent) {
    if (e.pointerType !== "mouse" || !desktop.matches || motion.matches || document.hidden) return;
    if (e.target instanceof Element && e.target.closest("[data-companion]")) return;
    touched = performance.now(); returning = false;
    root.dataset.chasing = "true";
    tx = clamp(e.clientX - 40, 8, innerWidth - 92);
    ty = clamp(e.clientY + 18, 72, innerHeight - 120);
    const control = e.target instanceof Element ? e.target.closest("a,button,input,textarea,select,[contenteditable=true]") : null;
    if (control) {
      const b = control.getBoundingClientRect();
      const choices = [[b.right + 12, b.top], [b.left - 94, b.top], [e.clientX - 40, b.bottom + 14], [e.clientX - 40, b.top - 84]];
      const clear = choices.filter(([cx, cy]) => cx >= 8 && cy >= 72 && cx + 80 < innerWidth && cy + 70 < innerHeight - 42);
      if (clear.length) [tx, ty] = clear.sort((a, c) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(c[0] - x, c[1] - y))[0];
    }
    root.style.setProperty("--look", e.clientX < x ? "-7deg" : "7deg");
    approached = true;
    go();
  }
  function reset() { stop(); park(true); touched = performance.now(); }
  function home() { touched = performance.now(); park(); }
  function pet() { touched = performance.now(); stop(); pose("sit"); }
  const events = new AbortController(), { signal } = events;
  window.addEventListener("pointermove", target, { signal, passive: true });
  window.addEventListener("resize", reset, { signal, passive: true });
  window.addEventListener("ansh-cat-home", home, { signal });
  window.addEventListener("ansh-cat-pet", pet, { signal });
  document.addEventListener("visibilitychange", () => { stop(); touched = performance.now(); if (!document.hidden) pose("sit"); }, { signal });
  motion.addEventListener("change", reset, { signal });
  desktop.addEventListener("change", reset, { signal });
  const idle = setInterval(() => {
    if (document.hidden || root.dataset.hidden === "true" || running) return;
    const now = performance.now(), seconds = (now - touched) / 1000;
    if (root.dataset.pose === "pounce" && now - arrival < 480) return;
    if (seconds > 24 && approached) { approached = false; park(); return; }
    pose(seconds > 32 ? "sleep" : seconds > 14 ? "sit" : seconds > 8 ? "groom" : seconds > 3 ? "look" : "sit");
  }, 500);
  reset();
  return () => { events.abort(); clearInterval(idle); stop(); };
}
