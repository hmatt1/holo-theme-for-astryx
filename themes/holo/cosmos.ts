/**
 * Original star and nebula artwork, drawn from a seed so every build produces
 * the same picture. Both tiles are white with varying opacity: the foil layer
 * in the theme gives them their colour.
 *
 * The two tiles are drawn at different sizes, so a card rarely shows the same
 * stars over the same clouds twice.
 */

// The tiles' edges, in pixels.
const STAR_TILE = 720;
const NEBULA_TILE = 560;
// The nebula is drawn larger than its tile, and by a different amount each
// way, so the two tiles fall out of step in both directions. Its noise is
// squeezed by the same amounts, so it comes out even.
const STRETCH = [1.6, 1.25];
/**
 * The most opaque the far layer gets. On the theme's FOIL_BASE it has to stay
 * under mid grey: see FOIL_LUMINANCE there.
 */
export const NEBULA_PEAK = 0.31;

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
    ...(at < reach ? [STAR_TILE] : []),
    ...(at > STAR_TILE - reach ? [-STAR_TILE] : []),
  ];
  return offsets(x)
    .flatMap(dx =>
      offsets(y).map(dy => draw(Math.round(x + dx), Math.round(y + dy))),
    )
    .join('');
}

/** A four-pointed glint: thin rays that curve in to the centre. */
function glint(x: number, y: number, r: number): string {
  const ray = (dx: number, dy: number) =>
    `C${x} ${y} ${x} ${y} ${round(x + dx)} ${round(y + dy)}`;
  // Upright rays are longer than level ones, as on a lens.
  const w = round(r * 0.6);
  return `M${x} ${round(y - r)}${ray(w, 0)}${ray(0, r)}${ray(-w, 0)}${ray(0, -r)}z`;
}

/**
 * The near layer: stars with a white point and a soft halo, and a few
 * glints. The halo falls off fast, so only a pixel or two at each centre is
 * bright enough to matter for text on top.
 */
export function cosmosSvg(seed = 400700): string {
  const next = random(seed);
  const between = (low: number, high: number) => low + (high - low) * next();
  const star = (x: number, y: number, r: number, opacity: number) =>
    wrapped(
      x,
      y,
      r,
      (cx, cy) =>
        `<circle cx="${cx}" cy="${cy}" r="${round(r)}" opacity="${opacity.toFixed(1).replace(/^0/, '')}"/>`,
    );

  // Mostly small stars, and a rare big one. A small star's halo is too faint
  // to see on its own, so each star also gets a point one pixel wide.
  let stars = '';
  let points = '';
  for (let i = 0; i < 100; i++) {
    const x = between(0, STAR_TILE);
    const y = between(0, STAR_TILE);
    stars += star(x, y, 3 + 12 * next() ** 3, between(0.4, 0.95));
    points += `M${Math.round(x)} ${Math.round(y)}h0`;
  }

  let glints = '';
  // One glint to each cell of a 2 by 3 grid, so no two sit side by side. The
  // columns leave a gap where the edge of a phone-sized card falls, which
  // would cut a glint in half.
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? between(420, 690) : between(40, 235);
    const y = (Math.floor(i / 2) + between(0.15, 0.85)) * (STAR_TILE / 3);
    const r = between(12, 24);
    glints += wrapped(x, y, r, (cx, cy) => glint(cx, cy, round(r)));
    stars += star(x, y, r * 0.38, 1);
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${STAR_TILE}" height="${STAR_TILE}">` +
    `<radialGradient id="s">` +
    `<stop stop-color="#fff"/>` +
    `<stop offset=".035" stop-color="#fff" stop-opacity=".7"/>` +
    `<stop offset=".1" stop-color="#fff" stop-opacity=".2"/>` +
    `<stop offset=".2" stop-color="#fff" stop-opacity=".07"/>` +
    `<stop offset=".5" stop-color="#fff" stop-opacity=".03"/>` +
    `<stop offset="1" stop-color="#fff" stop-opacity="0"/>` +
    `</radialGradient>` +
    `<path fill="#fff" opacity=".4" d="${glints}"/>` +
    `<g fill="url(#s)">${stars}</g>` +
    `<path stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".75" d="${points}"/></svg>`
  );
}

/**
 * The far layer, made from noise rather than shapes: clouds with wisps and
 * gaps, and a dusting of faint stars. Noise costs almost no markup, and the
 * browser draws it once per tile.
 */
export function nebulaSvg(seed = 7): string {
  const shoulder = (share: number) => Number((NEBULA_PEAK * share).toFixed(2));
  const filter = (id: string, content: string) =>
    `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">${content}</filter>`;
  // Each layer is noise turned into opacity: `gain` times the noise, less
  // `cut`. A high cut leaves only the peaks, which is what makes stars of it.
  const layer = (
    id: string,
    frequency: number,
    octaves: number,
    gain: number,
    cut: number,
    opacity: number,
  ) =>
    filter(
      id,
      `<feTurbulence type="fractalNoise" baseFrequency="${STRETCH.map(by => Number((frequency * by).toFixed(5))).join(' ')}" numOctaves="${octaves}" seed="${seed}" stitchTiles="stitch"/>` +
        `<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 ${gain} 0 0 0 ${-cut}"/>`,
    ) +
    `<rect width="100%" height="100%" opacity="${opacity}" filter="url(#${id})"/>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${NEBULA_TILE}" height="${NEBULA_TILE}">` +
    // Dust over a cloud must not add up to more than NEBULA_PEAK, so the
    // layers' sum rolls off to it. A hard limit would flatten the clouds.
    filter(
      'm',
      `<feComponentTransfer><feFuncA type="table" tableValues="0 ${shoulder(0.55)} ${shoulder(0.84)} ${NEBULA_PEAK}"/></feComponentTransfer>`,
    ) +
    `<g filter="url(#m)">` +
    layer('c', 0.005, 5, 2.6, 1, 1) +
    layer('d', 0.45, 2, 14, 10.9, 1) +
    `</g></svg>`
  );
}

export const COSMOS_SIZE = `${STAR_TILE}px ${STAR_TILE}px`;
export const NEBULA_SIZE = STRETCH.map(by => `${NEBULA_TILE * by}px`).join(' ');

const toUrl = (svg: string) =>
  `url("data:image/svg+xml,${svg
    .replaceAll('"', "'")
    .replace(/[#%<>]/g, character => encodeURIComponent(character))}")`;

/** The star tile as a CSS `url()`. */
export const cosmosTile = (): string => toUrl(cosmosSvg());

/** The nebula tile as a CSS `url()`. */
export const nebulaTile = (): string => toUrl(nebulaSvg());
