import assert from 'node:assert/strict';
import {test} from 'node:test';
import {contrast, mix, parseHex, type Rgb, spectral} from '../themes/holo/spectrum.ts';
import {
  cosmosSvg,
  cosmosTile,
  NEBULA_PEAK,
  nebulaSvg,
  nebulaTile,
} from '../themes/holo/cosmos.ts';
import {holoTheme} from '../themes/holo/holo.js';

const primary = holoTheme.components?.button?.['variant:primary'] as Record<
  string,
  string | Record<string, string>
>;

const holoCard = holoTheme.components?.card?.['variant:holo'] as Record<
  string,
  string | Record<string, string>
>;

const hexes = (value: string): Rgb[] =>
  (value.match(/#[0-9a-f]{6}/gi) ?? []).map(parseHex);

test('the spectrum runs from violet through green to red', () => {
  const [violet, green, red] = [spectral(0.1), spectral(0.45), spectral(0.75)];
  assert.ok(violet[2] > violet[1]);
  assert.ok(green[1] > green[0] && green[1] > green[2]);
  assert.ok(red[0] > red[1] && red[0] > red[2]);
});

test('primary button labels have 4.5:1 contrast along the whole gradient', () => {
  const ink = parseHex(primary['--color-on-accent'] as string);
  const stops = hexes(primary.backgroundImage as string);
  assert.ok(stops.length > 5);
  for (let i = 1; i < stops.length; i++) {
    for (let step = 0; step <= 20; step++) {
      const ratio = contrast(ink, mix(stops[i - 1], stops[i], step / 20));
      assert.ok(ratio >= 4.5, `stop ${i}, step ${step}: ${ratio.toFixed(2)}`);
    }
  }
});

test('card text has 4.5:1 contrast on every colour of the foil', () => {
  const text = parseHex(holoCard['--color-text-secondary'] as string);
  const foil = (holoCard['::before'] as Record<string, string>).backgroundImage;
  const stops = hexes(foil);
  assert.ok(stops.length > 5);
  for (const stop of stops) {
    const ratio = contrast(text, stop);
    assert.ok(ratio >= 4.5, `${ratio.toFixed(2)}`);
  }
});

test('the clouds only darken the foil', () => {
  // Overlay darkens wherever the surface under it is below mid grey. The
  // brightest cloud, on the card's base colour, has to stay there.
  const base = Math.max(...parseHex(holoCard.backgroundColor as string));
  assert.ok(base + NEBULA_PEAK * (1 - base) <= 0.5);
});

test('the artwork is the same on every build and stays small', () => {
  assert.equal(cosmosSvg(), cosmosSvg());
  assert.notEqual(cosmosSvg(1), cosmosSvg(2));
  assert.notEqual(nebulaSvg(1), nebulaSvg(2));
  assert.ok(cosmosTile().length < 8000);
  assert.ok(nebulaTile().length < 2000);
});
