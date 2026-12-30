import { createKnot, forms, type Pose } from "./knot";

// Keep pointer sampling and animation out of React's render loop.
export function mountKnot(
  canvas: HTMLCanvasElement,
  handle: HTMLButtonElement,
  onReady: (ready: boolean) => void,
  onPause: (paused: boolean) => void,
) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pose: Pose = { time: 0, yaw: 0, pitch: 0, form: 0, nextForm: 0, progress: 0, finish: 0 };
  const hero = handle.closest("section")!;
  let renderer: ReturnType<typeof createKnot>;
  let paused = motion.matches;
  let visible = false;
  let size = 0;
  let frame = 0;
  let last = 0;
  let drag: PointerEvent | null = null;
  let moved = false;
  let gravity = false;
  let speedX = 0;
  let speedY = 0;
  let hoverX = 0;
  let hoverY = 0;
  let tiltX = 0;
  let tiltY = 0;

  function draw() {
    renderer?.draw({ ...pose, progress: gravity ? 0.5 : pose.progress, yaw: pose.yaw + tiltX, pitch: pose.pitch + tiltY });
  }

  function animate(now: number) {
    frame = requestAnimationFrame(animate);
    // Spend extra frames on direct manipulation, cap idle motion at 30 fps.
    if (!drag && !pose.progress && now - last < 1000 / 30 - 1) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!drag) {
      pose.time += dt;
      pose.yaw += speedX * dt;
      pose.pitch += speedY * dt;
      const friction = Math.exp(-3.6 * dt);
      speedX *= friction;
      speedY *= friction;
      tiltX += (hoverX - tiltX) * (1 - Math.exp(-5 * dt));
      tiltY += (hoverY - tiltY) * (1 - Math.exp(-5 * dt));
    }
    if (pose.progress > 0) {
      pose.progress += dt / 0.8;
      if (pose.progress >= 1) settle();
    }
    draw();
  }

  function settle() {
    pose.form = pose.nextForm;
    pose.progress = 0;
  }

  function update() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || !size) return;
    if (!renderer) {
      const gl = canvas.getContext("webgl2", { antialias: true });
      if (!gl || gl.isContextLost()) return;
      renderer = createKnot(gl);
      if (!renderer) return;
      onReady(true);
      onPause(paused);
    }
    if (canvas.width !== size) canvas.width = canvas.height = size;
    draw();
    canvas.dataset.live = "";
    last = performance.now();
    if (!paused) frame = requestAnimationFrame(animate);
  }

  function pause(value: boolean) {
    paused = value;
    if (paused) {
      speedX = speedY = 0;
      settle();
    }
    onPause(paused);
    update();
  }

  function preference() {
    pause(motion.matches);
  }

  function down(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    handle.setPointerCapture(event.pointerId);
    speedX = speedY = 0;
    moved = false;
    drag = event;
  }

  function move(event: PointerEvent) {
    if (!drag) {
      if (paused || event.pointerType === "touch") return;
      const box = hero.getBoundingClientRect();
      hoverX = ((event.clientX - box.left) / box.width - 0.5) * 0.62;
      hoverY = ((event.clientY - box.top) / box.height - 0.5) * 0.52;
      return;
    }
    if (drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.clientX;
    const dy = event.clientY - drag.clientY;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    const scale = 5 / handle.clientWidth;
    const dt = Math.max(12, event.timeStamp - drag.timeStamp) / 1000;
    pose.yaw -= dx * scale;
    pose.pitch -= dy * scale;
    speedX = Math.max(-8, Math.min(8, -dx * scale / dt));
    speedY = Math.max(-8, Math.min(8, -dy * scale / dt));
    drag = event;
    if (paused) draw();
  }

  function release(event: PointerEvent) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (paused || event.timeStamp - drag.timeStamp > 80) speedX = speedY = 0;
    drag = null;
  }

  function resetHover() {
    hoverX = hoverY = 0;
  }

  function dispose() {
    cancelAnimationFrame(frame);
    renderer?.dispose();
    renderer = undefined;
    delete canvas.dataset.live;
  }

  function lost(event: Event) {
    event.preventDefault();
    dispose();
    onReady(false);
  }

  const resize = new ResizeObserver(([entry]) => {
    size = Math.min(960, Math.round(entry.contentRect.width * 2));
    update();
  });
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  resize.observe(canvas);
  intersection.observe(canvas);
  const events = new AbortController();
  const { signal } = events;
  document.addEventListener("visibilitychange", update, { signal });
  window.addEventListener("keydown", (event) => {
    if ((event.target as HTMLElement).closest("input,textarea,[contenteditable]")) return;
    if (event.shiftKey && event.key.toLowerCase() === "g") { gravity = !gravity; draw(); }
  }, { signal });
  window.addEventListener("scroll", () => {
    if (motion.matches || paused) return;
    pose.yaw = window.scrollY * 0.001;
    draw();
  }, { signal, passive: true });
  motion.addEventListener("change", preference, { signal });
  canvas.addEventListener("webglcontextlost", lost, { signal });
  canvas.addEventListener("webglcontextrestored", update, { signal });
  hero.addEventListener("pointermove", move, { signal });
  hero.addEventListener("pointerleave", resetHover, { signal });
  handle.addEventListener("pointerdown", down, { signal });
  handle.addEventListener("lostpointercapture", release, { signal });

  return {
    pause,
    wasDragged: () => moved,
    rotate(dx: number, dy: number) {
      speedX = speedY = 0;
      pose.yaw += dx;
      pose.pitch += dy;
      draw();
    },
    recolor(index: number) {
      pose.finish = index;
      draw();
    },
    reshape() {
      settle();
      pose.nextForm = (pose.form + 1) % forms.length;
      if (paused) settle();
      else pose.progress = 0.001;
      draw();
      return pose.nextForm;
    },
    save() {
      if (!renderer) return;
      // Read the frame synchronously before WebGL releases its drawing buffer.
      const filename = `ansh-${forms[pose.form].toLowerCase()}.png`;
      canvas.width = canvas.height = 1920;
      draw();
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.download = filename;
        a.href = URL.createObjectURL(blob);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      });
      canvas.width = canvas.height = size;
      draw();
    },
    destroy() {
      events.abort();
      resize.disconnect();
      intersection.disconnect();
      dispose();
    },
  };
}
