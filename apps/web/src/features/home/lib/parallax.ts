/** How far a section's centre is from the middle of the scrolling area, in pixels. Negative once it is above the middle. */
export function centreOffset(item: { top: number; height: number }, view: { top: number; height: number }): number {
  return item.top + item.height / 2 - (view.top + view.height / 2);
}

/** Far off-screen sections would otherwise drift their layers by thousands of pixels. */
export function clampShift(shift: number, limit = 1200): number {
  return Math.max(-limit, Math.min(limit, Math.round(shift)));
}
