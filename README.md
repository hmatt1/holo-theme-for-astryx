# Holo theme for Astryx

A dark, holographic theme for [Astryx](https://astryx.atmeta.com). Deep-space
surfaces, a visible-spectrum rainbow on primary buttons, progress bars and
selected tabs, and a `holo` card whose cosmos foil follows the pointer.

**[Try the demo](https://hmatt1.github.io/holo-theme-for-astryx/)**

![The demo app: holo cards, buttons, inputs and progress bars](docs/demo.png)

## Install

The package is on GitHub Packages, which asks for a token even for public
packages. Create a [classic personal access token](https://github.com/settings/tokens)
with the `read:packages` scope, then add this to your user-level `~/.npmrc`
(not to a file you commit):

```ini
@hmatt1:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=YOUR_TOKEN
```

In an app that already uses Astryx 0.7.18 or a later 0.7 release:

```bash
npm install @hmatt1/holo-theme-for-astryx
npx astryx theme add holo --package @hmatt1/holo-theme-for-astryx
```

`theme add` writes `src/astryx-themes`, which loads the theme and its CSS. Use
it in your app root:

```tsx
import {Theme} from '@astryxdesign/core/theme';
import {defaultThemeSlug, themeModes, themes} from './astryx-themes';

<Theme
  theme={themes[defaultThemeSlug]}
  mode={themeModes[defaultThemeSlug] ?? 'system'}>
  <App />
</Theme>;
```

The theme is designed for dark mode only. `themeModes` passes that on, so holo
always renders dark.

## Holo cards

```tsx
<Card variant="holo">…</Card>
<ClickableCard variant="holo" label="Open">…</ClickableCard>
```

The foil shifts on hover with CSS alone. To make it follow the pointer, call
this hook once, anywhere in your app:

```tsx
import {useHoloPointer} from '@hmatt1/holo-theme-for-astryx/pointer';

function App() {
  useHoloPointer();
  // …
}
```

One listener covers every holo card, including cards added later. It sets
`--holo-x` and `--holo-y` at most once per frame, and the foil moves with
`transform`. Outside React, `trackHoloPointer(root)` does the same and returns a
function that stops it.

A holo card clips its content. If you give it a fixed `height`, put a scrolling
element inside it.

## Accessibility

- With reduced motion on, the foil stays still.
- With increased contrast on, holo cards become plain dark cards.
- Primary button labels have at least 4.5:1 contrast along the whole gradient.
  The tests check this.
- In the demo card, at least 99.9% of the foil's area gives secondary text 4.5:1
  contrast at each of 49 measured pointer positions. A few tiny sparkles are
  brighter.

## Customize

Extend the theme to change part of it:

```ts
import {defineTheme} from '@astryxdesign/core/theme';
import {holoTheme} from '@hmatt1/holo-theme-for-astryx/themes/holo';

export const myTheme = defineTheme({
  name: 'my-holo',
  extends: holoTheme,
  localTokens: {'--holo-travel': '12%'}, // a calmer foil
});
```

## Develop

```bash
npm install
npm run demo       # build the theme and open the demo app locally
npm run build      # write the theme's CSS and JS, and dist/
npm run typecheck
npm test
npm run verify     # check the package the way npm will publish it
```

On Windows, `npm run verify` fails with `Cannot connect to C:` when Git's `tar`
comes before Windows' own on your `PATH`. Put `C:WindowsSystem32` first.

Every push to `main` rebuilds the [demo site](https://hmatt1.github.io/holo-theme-for-astryx/).

To release, run `npm version patch` (or `minor`) and `git push --follow-tags`.
The tag starts the publish workflow, which tests the packed theme in a new app
before publishing it.

## Credits

- The rainbow uses the `spectral_zucconi6` curve from Alan Zucconi's
  [Improving the Rainbow](https://www.alanzucconi.com/2017/07/15/improving-the-rainbow-2/).
- The foil was inspired by the cosmos effect in Simon Goellner's
  [pokemon-cards-css](https://github.com/simeydotme/pokemon-cards-css). This
  project shares no code or images with it.

This is an independent project, not affiliated with Meta.

[MIT](LICENSE)
