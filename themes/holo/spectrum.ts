/**
 * Visible-spectrum colours for the Holo theme.
 *
 * The curve is the `spectral_zucconi6` fit published by Alan Zucconi in
 * "Improving the Rainbow, Part 2":
 * https://www.alanzucconi.com/2017/07/15/improving-the-rainbow-2/
 * Each channel is the sum of two parabolic bumps, clipped at zero.
 */

export type Rgb = readonly [red: number, green: number, blue: number];

type Bump = readonly [scale: number, centre: number, offset: number];

const BUMPS: readonly (readonly [Bump, Bump])[] = [
  [
    [3.54585104, 0.69549072, 0.02312639],
    [3.9030714, 0.11748627, 0.8489713],
  ],
  [
    [2.93225262, 0.49228336, 0.15225084],
    [3.21182957, 0.86755042, 0.88445281],
  ],
  [
    [2.41593945, 0.2769988, 0.52607955],
    [3.96587128, 0.6607786, 0.73949448],
  ],
];

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const bump = (x: number, [scale, centre, offset]: Bump) =>
  clamp(1 - (scale * (x - centre)) ** 2 - offset);

/** The colour at `x`, where 0 is 400 nm (violet) and 1 is 700 nm (red). */
export function spectral(x: number): Rgb {
  const at = clamp(x);
  const [red, green, blue] = BUMPS.map(([a, b]) =>
    clamp(bump(at, a) + bump(at, b)),
  );
  return [red, green, blue];
}

export function mix(from: Rgb, to: Rgb, amount: number): Rgb {
  return [
    from[0] + (to[0] - from[0]) * amount,
    from[1] + (to[1] - from[1]) * amount,
    from[2] + (to[2] - from[2]) * amount,
  ];
}

/** WCAG relative luminance. */
export function luminance(color: Rgb): number {
  const [red, green, blue] = color.map(channel =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrast(a: Rgb, b: Rgb): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

export function parseHex(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

export function toHex(color: Rgb): string {
  return `#${color
    .map(channel =>
      Math.round(clamp(channel) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

const WHITE: Rgb = [1, 1, 1];

/** Scales a colour to full brightness, so the dim ends of the spectrum glow. */
export function brighten(color: Rgb): Rgb {
  const peak = Math.max(...color);
  return peak === 0
    ? color
    : [color[0] / peak, color[1] / peak, color[2] / peak];
}

/** Mixes in white until `color` reaches the wanted luminance. */
export function lift(color: Rgb, target: number): Rgb {
  let amount = 0;
  while (luminance(mix(color, WHITE, amount)) < target && amount < 1) {
    amount += 0.01;
  }
  return mix(color, WHITE, Math.min(1, amount));
}

/** Darkens `color` until it is no brighter than the wanted luminance. */
export function cap(color: Rgb, target: number): Rgb {
  let scale = 1;
  const scaled = (): Rgb => [
    color[0] * scale,
    color[1] * scale,
    color[2] * scale,
  ];
  while (luminance(scaled()) > target && scale > 0) scale -= 0.005;
  return scaled();
}

// The ends of the visible range fade to black, so stop short of them.
const FIRST = 0.1;
const LAST = 0.88;

/** Evenly spaced spectrum samples, violet to red. */
export function spectrumStops(count: number, minLuminance = 0): Rgb[] {
  return Array.from({length: count}, (_, index) =>
    lift(
      brighten(spectral(FIRST + ((LAST - FIRST) * index) / (count - 1))),
      minLuminance,
    ),
  );
}

/** Stops for a gradient that repeats without a seam: red returns to violet. */
export function loopStops(count: number, minLuminance = 0): Rgb[] {
  const stops = spectrumStops(count, minLuminance);
  return [...stops, stops[0]];
}

export function gradient(angle: string, stops: readonly Rgb[]): string {
  return `linear-gradient(${angle}, ${stops.map(toHex).join(', ')})`;
}

/** A repeating gradient whose full cycle is `period` long, from `start`. */
export function repeating(
  angle: string,
  stops: readonly Rgb[],
  period: number,
  unit: 'px' | '%',
  start = 0,
): string {
  const last = stops.length - 1;
  const list = stops.map(
    (stop, index) =>
      `${toHex(stop)} ${Number((start + (period * index) / last).toFixed(2))}${unit}`,
  );
  return `repeating-linear-gradient(${angle}, ${list.join(', ')})`;
}
