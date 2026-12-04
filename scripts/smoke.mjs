// Installs the package in a new app, the way a user would, and checks that the
// theme can be added and the holo variant typechecks.
//
//   node scripts/smoke.mjs <path to .tgz | package@version>

import {execSync} from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';

const given = process.argv[2];
if (!given) throw new Error('Pass a .tgz path or a package@version.');
const spec = existsSync(given) ? resolve(given) : given;
const {name, devDependencies} = JSON.parse(readFileSync('package.json', 'utf8'));
const app = mkdtempSync(join(tmpdir(), 'holo-smoke-'));
const run = command => execSync(command, {cwd: app, stdio: 'inherit'});
const dev = [
  '@astryxdesign/core',
  '@astryxdesign/cli',
  '@stylexjs/stylex',
  'react',
  'react-dom',
  '@types/react',
  '@types/react-dom',
  'typescript',
].map(dependency => `"${dependency}@${devDependencies[dependency]}"`);

try {
  mkdirSync(join(app, 'src'));
  writeFileSync(
    join(app, 'package.json'),
    JSON.stringify({name: 'holo-smoke', private: true, type: 'module'}),
  );
  run(`npm install --no-audit --no-fund ${dev.join(' ')} "${spec}"`);
  writeFileSync(
    join(app, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'bundler',
        lib: ['ES2023', 'DOM'],
        jsx: 'react-jsx',
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        allowJs: true,
      },
      include: ['src'],
    }),
  );
  run(`npx astryx theme add holo --package ${name}`);
  writeFileSync(
    join(app, 'src', 'App.tsx'),
    `import {Card} from '@astryxdesign/core/Card';
import {Theme} from '@astryxdesign/core/theme';
import {useHoloPointer} from '${name}/pointer';
import {defaultThemeSlug, themeModes, themes} from './astryx-themes';

export function App() {
  useHoloPointer();
  return (
    <Theme
      theme={themes[defaultThemeSlug]}
      mode={themeModes[defaultThemeSlug] ?? 'system'}>
      <Card variant="holo">Hello</Card>
      {/* @ts-expect-error: proves that unknown variants are still rejected */}
      <Card variant="not-a-variant">Hello</Card>
    </Theme>
  );
}
`,
  );
  run('npx tsc');
  console.log(`\n${given} installs, adds its theme and typechecks.`);
} finally {
  rmSync(app, {recursive: true, force: true, maxRetries: 5});
}
