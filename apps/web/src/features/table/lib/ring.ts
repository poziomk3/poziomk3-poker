/**
 * Geometry of the turn timer drawn around an avatar.
 *
 * The name plate overlaps the bottom of the avatar, so the part of the circle behind it can't be seen. The timer
 * covers only the part that can: it starts where the plate cuts the avatar on the lower left, runs clockwise over
 * the top and ends where the plate cuts it on the lower right. Then "the arc is gone" means "time is up".
 */

/** The svg is a 40-unit square; the ring is a circle in it. */
export const RING_CENTER = 20;
export const RING_RADIUS = 18;

// These mirror the CSS: the avatar is 4.4em across, the svg is 0.7em larger, and the plate overlaps the
// avatar's bottom by 0.75em (Avatar.module.css `.lg`, Seat.module.css `.plate`).
const AVATAR_EM = 4.4;
const SVG_EM = AVATAR_EM + 0.7;
const PLATE_OVERLAP_EM = 0.75;

/** Half of the angle, in degrees around the bottom, that is hidden behind the plate. */
export function hiddenHalfAngle(): number {
  const ringEm = (RING_RADIUS / 40) * SVG_EM;
  const plateTopEm = AVATAR_EM / 2 - PLATE_OVERLAP_EM; // below the avatar's middle
  return (Math.acos(plateTopEm / ringEm) * 180) / Math.PI;
}

const point = (degrees: number) => ({
  x: RING_CENTER + RING_RADIUS * Math.cos((degrees * Math.PI) / 180),
  y: RING_CENTER + RING_RADIUS * Math.sin((degrees * Math.PI) / 180),
});
const round = (n: number) => Math.round(n * 100) / 100;

/** The visible arc: its two ends and an svg path from the lower left, clockwise, to the lower right. */
export function ringArc() {
  const half = hiddenHalfAngle();
  // In svg coordinates y points down, so 90 degrees is the bottom and larger angles go clockwise.
  const start = point(90 + half);
  const end = point(90 - half);
  const d = `M${round(start.x)} ${round(start.y)} A${RING_RADIUS} ${RING_RADIUS} 0 1 1 ${round(end.x)} ${round(end.y)}`;
  return { start, end, d };
}

/**
 * The dash offset (the path is 100 long) for `remainingMs` of `totalMs`: 0 shows the whole arc, -100 none. A negative
 * offset removes the arc from its start, so it shrinks clockwise toward its end.
 */
export function ringOffset(remainingMs: number, totalMs: number): number {
  const left = Math.min(1, Math.max(0, remainingMs / totalMs));
  return (left - 1) * 100;
}
