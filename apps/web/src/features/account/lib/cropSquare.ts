export interface Crop {
  /** Top left corner of the square to cut out of the picture, and its side. */
  x: number;
  y: number;
  side: number;
}

/** The biggest centred square in a picture of this size. */
export function cropSquare(width: number, height: number): Crop {
  const side = Math.min(width, height);
  return { x: Math.floor((width - side) / 2), y: Math.floor((height - side) / 2), side };
}
