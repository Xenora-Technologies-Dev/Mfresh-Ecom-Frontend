import type { PointerEvent } from "react";

const MAX_TILT = 6;

function canTilt(): boolean {
  return window.matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  ).matches;
}

function onPointerMove(e: PointerEvent<HTMLElement>) {
  if (!canTilt()) return;
  const el = e.currentTarget;
  const box = el.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width - 0.5;
  const y = (e.clientY - box.top) / box.height - 0.5;
  el.style.transform = `perspective(900px) rotateX(${(-y * 2 * MAX_TILT).toFixed(2)}deg) rotateY(${(x * 2 * MAX_TILT).toFixed(2)}deg)`;
}

function onPointerLeave(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.transform = "";
}

/** Tilts an element towards the mouse in 3D. Spread on the element. */
export const tiltHandlers = { onPointerMove, onPointerLeave };
