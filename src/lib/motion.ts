/** Small motion helpers. Every animation here respects "reduce motion". */

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

export function prefersReducedMotion(): boolean {
  return reduced.matches;
}

export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Calls `step` once per frame with progress from 0 to 1 and returns a cancel
 * function. With reduced motion it jumps straight to the end.
 */
export function tween(duration: number, step: (progress: number) => void): () => void {
  if (prefersReducedMotion()) {
    step(1);
    return () => {};
  }
  let frame = 0;
  let start: number | null = null;
  const tick = (now: number) => {
    start ??= now;
    const progress = Math.min(1, (now - start) / duration);
    step(progress);
    if (progress < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

/** Runs `callback` the first time `element` is properly on screen. */
export function onFirstView(element: Element, callback: () => void, threshold = 0.4): () => void {
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      callback();
    },
    { threshold },
  );
  observer.observe(element);
  return () => observer.disconnect();
}

const running = new WeakMap<HTMLCanvasElement, () => void>();

function begin(canvas: HTMLCanvasElement, next: HTMLCanvasElement): CanvasRenderingContext2D {
  running.get(canvas)?.();
  if (canvas.width !== next.width || canvas.height !== next.height) {
    canvas.width = next.width;
    canvas.height = next.height;
  }
  return canvas.getContext('2d')!;
}

/** Replaces the picture at once. */
export function show(canvas: HTMLCanvasElement, next: HTMLCanvasElement): void {
  begin(canvas, next).drawImage(next, 0, 0);
}

/** Replaces the picture row by row, in the order a cipher works through it. */
export function scan(canvas: HTMLCanvasElement, next: HTMLCanvasElement): void {
  const context = begin(canvas, next);
  const { width, height } = next;
  let done = 0;
  const cancel = tween(900, (progress) => {
    const rows = Math.round(easeInOut(progress) * height);
    if (rows > done) context.drawImage(next, 0, done, width, rows - done, 0, done, width, rows - done);
    done = rows;
    if (rows < height) {
      context.fillStyle = '#17203a'; // the next frame paints over this line
      context.fillRect(0, rows, width, 2);
    }
  });
  running.set(canvas, cancel);
}

/** Spreads the new picture out from one point. */
export function ripple(canvas: HTMLCanvasElement, next: HTMLCanvasElement, x: number, y: number): void {
  const context = begin(canvas, next);
  const reach = Math.hypot(Math.max(x, next.width - x), Math.max(y, next.height - y));
  const cancel = tween(550, (progress) => {
    context.save();
    context.beginPath();
    context.arc(x, y, easeOut(progress) * reach + 1, 0, Math.PI * 2);
    context.clip();
    context.drawImage(next, 0, 0);
    context.restore();
  });
  running.set(canvas, cancel);
}
