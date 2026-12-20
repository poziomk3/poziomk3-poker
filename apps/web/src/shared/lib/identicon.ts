/** A 32-bit FNV-1a hash: tiny, fast, and the same everywhere. */
function fnv(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const GRID = 5;

/** Which of the 5 x 5 squares are filled. The pattern is mirrored left to right, like the ones GitHub makes. */
export function identiconCells(seed: string): boolean[][] {
  const bits = fnv(seed);
  const half = (GRID + 1) / 2;
  const cells = Array.from({ length: GRID }, (_, row) => {
    const left = Array.from({ length: half }, (_, col) => ((bits >>> (row * half + col)) & 1) === 1);
    return [...left, ...left.slice(0, GRID - half).reverse()];
  });
  // A blank picture would be dull, so every one has at least its middle column lit.
  if (!cells.some((row) => row.some(Boolean))) for (const row of cells) row[half - 1] = true;
  return cells;
}

/** A picture made from a name or id: always the same for the same text, different for different text. */
export function identicon(seed: string): string {
  const hue = fnv(`${seed}|hue`) % 360;
  const size = 100;
  const pad = 10;
  const cell = (size - pad * 2) / GRID;
  const squares = identiconCells(seed)
    .flatMap((row, y) =>
      row.map((on, x) =>
        on ? `<rect x="${pad + x * cell}" y="${pad + y * cell}" width="${cell}" height="${cell}" rx="2"/>` : '',
      ),
    )
    .join('');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">` +
    `<rect width="${size}" height="${size}" fill="hsl(${hue} 32% 22%)"/>` +
    `<g fill="hsl(${hue} 70% 66%)">${squares}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
