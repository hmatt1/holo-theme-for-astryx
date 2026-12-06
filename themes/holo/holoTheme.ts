import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme, type TokenValue} from '@astryxdesign/core/theme';
import {COSMOS_SIZE, cosmosTile, NEBULA_SIZE, nebulaTile} from './cosmos';
import {
  cap,
  gradient,
  loopStops,
  mix,
  parseHex,
  repeating,
  type Rgb,
  spectrumStops,
} from './spectrum';

/** The theme is drawn for dark only. `theme add` passes this on to the app. */
export const colorModes = ['dark'] as const;

/** Near-black violet, used for labels that sit on the rainbow. */
const INK = '#0d0a1f';
const DEEP = '#0b0918';
// Empty space on the foil. Not black, so the foil tints the whole card and not
// just the stars. Any lighter and the clouds on it would pass mid grey: see
// FOIL_LUMINANCE. A test checks this.
const FOIL_BASE = '#343246';

const palette = themePalette({accent: '#b7a6ff', neutral: '#6a6694'});

/** Replaces a palette token's dark value and keeps its light one. */
const dark = (
  name: keyof typeof palette.tokens,
  value: string,
): Record<string, TokenValue> => {
  const base = palette.tokens[name];
  const light = typeof base === 'string' ? base : base?.[0];
  return {[name]: [light ?? value, value]};
};

type Styles = Record<string, string>;

/**
 * The palette's per-part text colours. It writes each one as an @light and an
 * @dark block, which compile to very long selectors. They are all colours, so
 * one light-dark() value does the same in a fraction of the CSS.
 */
const readableText = Object.fromEntries(
  Object.entries(palette.components).map(([part, rules]) => [
    part,
    Object.fromEntries(
      Object.entries(rules).map(([key, modes]) => {
        const light = modes['@light'] as Styles;
        const night = modes['@dark'] as Styles;
        return [
          key,
          Object.fromEntries(
            Object.keys(night).map(name => [
              name,
              `light-dark(${light[name]}, ${night[name]})`,
            ]),
          ),
        ];
      }),
    ),
  ]),
);

// Light enough everywhere for INK to read on it.
const soften = (stops: Rgb[], color: string, amount: number) =>
  stops.map(stop => mix(stop, parseHex(color), amount));

const labelRainbow = gradient(
  '100deg',
  soften(spectrumStops(9, 0.42), '#ece6ff', 0.38),
);
const lineRainbow = gradient('90deg', spectrumStops(9, 0.2));
const progressRainbow = repeating(
  '90deg',
  soften(loopStops(8, 0.24), '#ece6ff', 0.18),
  520,
  'px',
);
// The foil's colours, cool then warm. A full rainbow would pass through green
// and yellow, which turn murky on a surface dark enough to read text on.
const MAGENTA = '#e23dd0';
const FOIL_COLORS = [
  '#8a5cff', // violet
  '#3d6bff', // blue
  '#12b8e6', // cyan
  '#3d6bff',
  '#8a5cff',
  MAGENTA,
  '#ff3db5', // pink
  MAGENTA,
  '#8a5cff',
];
// The card's edge is the same foil, seen at full brightness.
const edgeRainbow = gradient('135deg', FOIL_COLORS.map(parseHex));
// The foil overlays the artwork: up to mid grey the artwork only darkens the
// foil's colour, so text reads on any colour that stays under this luminance.
// (#e6e3f8 needs 0.135 for 4.5:1.) Only the centres of the stars and glints
// go above it.
const FOIL_LUMINANCE = 0.12;
const FOIL_PERIOD = 46;
// Starts the cycle where it puts magenta, the colour that glows the most for
// its luminance, at the middle of the foil: under the light.
const foilRainbow = repeating(
  '112deg',
  FOIL_COLORS.map(color => cap(parseHex(color), FOIL_LUMINANCE)),
  FOIL_PERIOD,
  '%',
  50 - (FOIL_PERIOD * FOIL_COLORS.indexOf(MAGENTA)) / (FOIL_COLORS.length - 1),
);
// Light falls on the middle of the foil, which the pointer helper keeps under
// the pointer, and fades to shadow around it. The shadow stays light enough
// for the far side of the card to keep its stars.
const SHADE = '6 4 20';
const foilLight = `radial-gradient(closest-side, transparent 8%, rgb(${SHADE} / 0.2) 34%, rgb(${SHADE} / 0.5) 64%, rgb(${SHADE} / 0.72))`;

const layer = (color: string) => `linear-gradient(${color}, ${color})`;

export const holoTheme = defineTheme({
  name: 'holo',
  radius: {base: 4, multiplier: 1.25},
  typography: {
    body: {
      family: 'system-ui',
      fallbacks: '-apple-system, "Segoe UI", Roboto, sans-serif',
    },
    code: {
      family: 'ui-monospace',
      fallbacks: '"Cascadia Code", Menlo, Consolas, monospace',
    },
  },

  tokens: {
    ...palette.tokens,
    ...dark('--color-background-body', DEEP),
    ...dark('--color-background-surface', '#121023'),
    ...dark('--color-background-card', '#17142b'),
    ...dark('--color-background-popover', '#1d1a35'),
    ...dark('--color-background-muted', '#1b1830'),
    ...dark('--color-text-primary', '#f5f3ff'),
    ...dark('--color-text-secondary', '#b5b1d6'),
    ...dark('--color-icon-secondary', '#b5b1d6'),
    ...dark('--color-on-accent', INK),
    ...dark('--focus-outline-color', '#8ff3e4'),
  },

  localTokens: {
    // How far the foil slides, as a share of its own size. The foil is twice
    // the card's size, so 25% carries its centre to the card's edge.
    '--holo-travel': '25%',
    // The foil is what darkens the clouds enough for text. Below about half,
    // they no longer give it 4.5:1.
    '--holo-foil-opacity': '1',
  },

  components: {
    ...readableText,
    card: {
      ...readableText.card,
      // The card paints stars and clouds in white on a dark base. The
      // ::before layer overlays a moving rainbow, lit around the pointer, so
      // the light and colours slide while the stars stay.
      // ::after and box-shadow belong to Core (hover, elevation, selection).
      'variant:holo': {
        position: 'relative',
        isolation: 'isolate',
        overflow: 'clip',
        border: '1px solid transparent',
        backgroundColor: FOIL_BASE,
        backgroundImage: `${cosmosTile()}, ${nebulaTile()}, ${layer(FOIL_BASE)}, ${edgeRainbow}`,
        backgroundSize: `${COSMOS_SIZE}, ${NEBULA_SIZE}, auto, auto`,
        backgroundOrigin: 'padding-box, padding-box, padding-box, border-box',
        backgroundClip: 'padding-box, padding-box, padding-box, border-box',
        '--color-text-primary': '#ffffff',
        '--color-text-secondary': '#e6e3f8',
        '::before': {
          content: '""',
          position: 'absolute',
          // Twice the card's size, and a little over, so that at full travel
          // its edge is still outside the card.
          inset: 'calc(-50% - 2px)',
          zIndex: '-1',
          pointerEvents: 'none',
          backgroundImage: `${foilLight}, ${foilRainbow}`,
          mixBlendMode: 'overlay',
          opacity: 'var(--holo-foil-opacity)',
          transform:
            'translate(calc(var(--holo-x, -0.35) * var(--holo-travel)), calc(var(--holo-y, -0.4) * var(--holo-travel)))',
          // The pointer helper shortens this, so the light keeps up with it.
          transition:
            'transform var(--holo-duration, 700ms) cubic-bezier(0.16, 1, 0.3, 1)',
        },
        // Without the pointer helper, hovering still sweeps the foil across.
        ':hover::before': {
          transform:
            'translate(calc(var(--holo-x, 0.35) * var(--holo-travel)), calc(var(--holo-y, 0.3) * var(--holo-travel)))',
        },
      },
    },

    button: {
      'variant:primary': {
        backgroundColor: '#b7a6ff',
        backgroundImage: labelRainbow,
        '--color-on-accent': INK,
        ':hover': {
          backgroundImage: `${layer('rgb(255 255 255 / 0.22)')}, ${labelRainbow}`,
        },
        ':active': {
          backgroundImage: `${layer('rgb(255 255 255 / 0.42)')}, ${labelRainbow}`,
        },
        ':is(:disabled, [aria-disabled="true"])': {backgroundImage: 'none'},
      },
    },

    'progress-bar-fill': {
      'variant:accent': {backgroundImage: progressRainbow},
    },

    'tab-indicator': {
      selected: {backgroundImage: lineRainbow},
    },
  },

  adaptations: {
    rules: [
      {
        when: {motion: 'reduce'},
        value: {localTokens: {'--holo-travel': '0%'}},
      },
      {
        when: {contrast: 'more'},
        value: {
          localTokens: {'--holo-foil-opacity': '0'},
          components: {
            card: {
              'variant:holo': {
                backgroundColor: DEEP,
                backgroundImage: 'none',
                borderColor: 'var(--color-border-control)',
              },
            },
          },
        },
      },
    ],
  },
});
