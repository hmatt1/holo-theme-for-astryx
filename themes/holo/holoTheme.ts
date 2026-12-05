import {themePalette} from '@astryxdesign/core/palette';
import {defineTheme, type TokenValue} from '@astryxdesign/core/theme';
import {COSMOS_SIZE, cosmosTile, grainTile} from './cosmos';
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
// Grey-violet rather than black, so the foil tints the whole card and not just
// the stars. The multiplied layer brings it back down to a dark surface.
const FOIL_BASE = '#35314e';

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
const edgeRainbow = gradient(
  '135deg',
  soften(loopStops(8, 0.12), '#1b1830', 0.35),
);
const progressRainbow = repeating(
  '90deg',
  soften(loopStops(8, 0.24), '#ece6ff', 0.18),
  520,
  'px',
);
// Green and yellow are far brighter than blue and red. Capping them keeps text
// on the foil readable wherever the light falls.
const foilRainbow = repeating(
  '112deg',
  soften(loopStops(9, 0.2), '#ece6ff', 0.12).map(stop => cap(stop, 0.4)),
  34,
  '%',
);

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
    '--holo-foil-opacity': '1',
  },

  components: {
    ...readableText,
    card: {
      ...readableText.card,
      // The card paints its own stars, and the ::before layer multiplies a
      // moving rainbow into them, so the colours slide while the stars stay.
      // ::after and box-shadow belong to Core (hover, elevation, selection).
      'variant:holo': {
        position: 'relative',
        isolation: 'isolate',
        overflow: 'clip',
        border: '1px solid transparent',
        backgroundColor: FOIL_BASE,
        backgroundImage: `${cosmosTile()}, ${grainTile()}, ${layer(FOIL_BASE)}, ${edgeRainbow}`,
        backgroundSize: `${COSMOS_SIZE}, 128px 128px, auto, auto`,
        backgroundOrigin: 'padding-box, padding-box, padding-box, border-box',
        backgroundClip: 'padding-box, padding-box, padding-box, border-box',
        '--color-text-primary': '#ffffff',
        '--color-text-secondary': '#e6e3f8',
        '::before': {
          content: '""',
          position: 'absolute',
          inset: '-50%',
          zIndex: '-1',
          pointerEvents: 'none',
          backgroundImage: `radial-gradient(closest-side, transparent 8%, rgb(6 4 20 / 0.66) 90%), ${foilRainbow}`,
          mixBlendMode: 'multiply',
          opacity: 'var(--holo-foil-opacity)',
          transform:
            'translate(calc(var(--holo-x, -0.35) * var(--holo-travel)), calc(var(--holo-y, -0.4) * var(--holo-travel)))',
          transition: 'transform 500ms cubic-bezier(0.16, 1, 0.3, 1)',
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
