/**
 * An original star-and-nebula tile, drawn from a seed so every build produces
 * the same artwork. Shapes are white with varying opacity: the foil layer in
 * the theme multiplies the rainbow into them.
 */

const SIZE = 280;

/** mulberry32: a small seeded random generator. */
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (value: number) => Number(value.toFixed(1));

/** Repeats a shape across the tile's edges so the pattern has no seams. */
function wrapped(
  x: number,
  y: number,
  reach: number,
  draw: (x: number, y: number) => string,
): string {
  const offsets = (at: number) => [
    0,
    ...(at < reach ? [SIZE] : []),
    ...(at > SIZE - reach ? [-SIZE] : []),
  ];
  return offsets(x)
    .flatMap(dx => offsets(y).map(dy => draw(round(x + dx), round(y + dy))))
    .join('');
}

/** A four-pointed glint. */
function glint(x: number, y: number, r: number): string {
  const w = round(r * 0.14);
  const n = round(r);
  return `M${x} ${round(y - n)}l${w} ${round(n - w)} ${round(n - w)} ${w} ${round(w - n)} ${w} ${-w} ${round(n - w)} ${-w} ${round(w - n)} ${round(w - n)} ${-w} ${round(n - w)} ${-w}z`;
}

export function cosmosSvg(seed = 400700): string {
  const next = random(seed);
  const between = (low: number, high: number) => low + (high - low) * next();

  let clouds = '';
  for (let i = 0; i < 5; i++) {
    const r = round(between(45, 85));
    clouds += wrapped(
      between(0, SIZE),
      between(0, SIZE),
      r,
      (x, y) => `<circle cx="${x}" cy="${y}" r="${r}"/>`,
    );
  }

  // Orbs gather along a drifting diagonal band, like a galaxy seen edge on.
  let orbs = '';
  for (let i = 0; i < 34; i++) {
    const along = between(0, SIZE);
    const drift = (next() + next() + next() - 1.5) * 95;
    const x = (along + SIZE) % SIZE;
    const y = (along + drift + 2 * SIZE) % SIZE;
    const r = round(1.5 + 13 * next() ** 2.6);
    const opacity = Number(between(0.12, 0.34).toFixed(2));
    orbs += wrapped(
      x,
      y,
      r,
      (cx, cy) =>
        `<circle cx="${cx}" cy="${cy}" r="${r}" opacity="${opacity}"/>`,
    );
  }

  let dust = '';
  for (let i = 0; i < 70; i++) {
    const r = round(between(0.4, 1.1));
    dust += `<circle cx="${round(between(2, SIZE - 2))}" cy="${round(between(2, SIZE - 2))}" r="${r}"/>`;
  }

  let glints = '';
  for (let i = 0; i < 7; i++) {
    const r = between(4, 9);
    glints += wrapped(between(0, SIZE), between(0, SIZE), r, (x, y) =>
      glint(x, y, r),
    );
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" fill="#fff">` +
    `<radialGradient id="c"><stop stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
    `<g fill="url(#c)">${clouds}</g>${orbs}` +
    `<g opacity=".5">${dust}<path d="${glints}"/></g></svg>`
  );
}

export const COSMOS_SIZE = `${SIZE}px ${SIZE}px`;

const toUrl = (svg: string) =>
  `url("data:image/svg+xml,${svg
    .replaceAll('"', "'")
    .replace(/[#%<>]/g, character => encodeURIComponent(character))}")`;

/** The tile as a CSS `url()`. */
export function cosmosTile(seed?: number): string {
  return toUrl(cosmosSvg(seed));
}

/**
 * Fine white grain. The foil blends dark colours, which leaves too few shades
 * for a smooth gradient and shows as streaks. Grain breaks the steps up.
 */
export function grainTile(): string {
  return toUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">' +
      '<filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch"/>' +
      '<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .09 0 0 0 0"/></filter>' +
      '<rect width="128" height="128" filter="url(#g)"/></svg>',
  );
}
