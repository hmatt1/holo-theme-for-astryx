import {AppShell} from '@astryxdesign/core/AppShell';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {CodeBlock} from '@astryxdesign/core/CodeBlock';
import {Link} from '@astryxdesign/core/Link';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Switch} from '@astryxdesign/core/Switch';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {Heading, Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Theme} from '@astryxdesign/core/theme';
import {StrictMode, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {useHoloPointer} from '../src/index.ts';
import {holoTheme} from '../themes/holo/holo.js';
import '../themes/holo/holo.css';
import './demo.css';

const REPO = 'https://github.com/hmatt1/holo-theme-for-astryx';

const INSTALL = `npm install @hmatt1/holo-theme-for-astryx
npx astryx theme add holo --package @hmatt1/holo-theme-for-astryx`;

const USAGE = `import {Card} from '@astryxdesign/core/Card';
import {useHoloPointer} from '@hmatt1/holo-theme-for-astryx/pointer';

function App() {
  useHoloPointer(); // once, anywhere: the light follows the pointer
  return <Card variant="holo">…</Card>;
}`;

function Controls() {
  return (
    <div className="stack">
      <div className="row">
        <Button variant="primary" label="Launch" />
        <Button variant="primary" size="lg" label="Start the observation" />
        <Button variant="primary" label="Disabled" isDisabled />
        <Button variant="primary" label="Loading" isLoading />
      </div>
      <div className="row">
        <Button label="Secondary" />
        <Button variant="ghost" label="Ghost" />
        <Button variant="destructive" label="Delete" />
      </div>
      <div className="row">
        <Badge variant="purple" label="Nebula" />
        <Badge variant="cyan" label="Ion" />
        <Badge variant="green" label="Online" />
        <Badge variant="pink" label="Pulsar" />
      </div>
    </div>
  );
}

function Form() {
  const [name, setName] = useState('Andromeda');
  const [on, setOn] = useState(true);
  return (
    <div className="split">
      <TextInput label="Object name" value={name} onChange={setName} />
      <Switch label="Track automatically" value={on} onChange={setOn} />
    </div>
  );
}

function Progress() {
  return (
    <div className="stack">
      <ProgressBar label="Calibration" value={8} hasValueLabel />
      <ProgressBar label="Exposure" value={46} hasValueLabel />
      <ProgressBar label="Transfer" value={94} hasValueLabel />
      <ProgressBar label="Paused" value={60} isDisabled />
    </div>
  );
}

const PANELS = [
  {value: 'controls', label: 'Buttons', content: <Controls />},
  {value: 'form', label: 'Form', content: <Form />},
  {value: 'progress', label: 'Progress', content: <Progress />},
];

function Demo() {
  useHoloPointer();
  const [tab, setTab] = useState('controls');

  return (
    <AppShell height="auto">
      <div className="page">
        <header className="intro">
          <Heading level={1} type="display-2">
            Holo, a theme for Astryx
          </Heading>
          <Text type="large" color="secondary" as="p">
            Deep-space surfaces, a visible-spectrum rainbow for actions and
            progress, and a cosmos foil card that catches the light as your
            pointer moves or the page scrolls.
          </Text>
          <div className="row">
            <Button variant="primary" label="Install" href="#install" />
            <Button label="View on GitHub" href={REPO} />
          </div>
        </header>

        <section className="cards" aria-label="Holo cards">
          <Card variant="holo" data-testid="card">
            <div className="card-body feature">
              <Heading level={2}>Spiral galaxy</Heading>
              <Text color="secondary" as="p">
                Move your pointer across the card, or scroll it past on a
                phone. The stars stay put while the light sweeps through them.
              </Text>
            </div>
          </Card>
          <ClickableCard
            variant="holo"
            label="Open the star chart"
            onClick={() => {}}
            data-testid="clickable">
            <div className="card-body">
              <Heading level={2}>Star chart</Heading>
              <Text color="secondary" as="p">
                Clickable cards keep their hover, press and focus states.
              </Text>
            </div>
          </ClickableCard>
          <Card data-testid="plain">
            <div className="card-body">
              <Heading level={2}>Quiet space</Heading>
              <Text color="secondary" as="p">
                Cards without the variant stay plain, so the foil is saved for
                what matters.
              </Text>
            </div>
          </Card>
        </section>

        <section className="section" aria-labelledby="components">
          <Heading level={2} id="components">
            Components
          </Heading>
          <TabList
            value={tab}
            onChange={setTab}
            role="tablist"
            aria-label="Components"
            hasDivider>
            {PANELS.map(panel => (
              <Tab
                key={panel.value}
                value={panel.value}
                label={panel.label}
                panelId={`panel-${panel.value}`}
              />
            ))}
          </TabList>
          {PANELS.map(panel => (
            <div
              key={panel.value}
              id={`panel-${panel.value}`}
              role="tabpanel"
              aria-label={panel.label}
              hidden={tab !== panel.value}
              className="panel">
              {panel.content}
            </div>
          ))}
        </section>

        <section className="section" id="install" aria-labelledby="install-heading">
          <Heading level={2} id="install-heading">
            Install
          </Heading>
          <Text color="secondary" as="p">
            The package is on GitHub Packages, which needs a token with the{' '}
            <code>read:packages</code> scope.{' '}
            <Link href={`${REPO}#install`}>Set up the token</Link>, then run:
          </Text>
          <CodeBlock code={INSTALL} language="bash" width="100%" />
          <Text color="secondary" as="p">
            Give a card the holo variant, and call the pointer hook once:
          </Text>
          <CodeBlock code={USAGE} language="tsx" width="100%" />
        </section>

        <footer className="footer">
          <Text type="supporting" color="secondary" as="p">
            The rainbow uses Alan Zucconi’s{' '}
            <Link href="https://www.alanzucconi.com/2017/07/15/improving-the-rainbow-2/">
              spectral curve
            </Link>
            . The foil was inspired by Simon Goellner’s{' '}
            <Link href="https://github.com/simeydotme/pokemon-cards-css">
              holographic card effects
            </Link>
            . MIT licensed. Not affiliated with Meta.
          </Text>
        </footer>
      </div>
    </AppShell>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={holoTheme} mode="dark">
      <Demo />
    </Theme>
  </StrictMode>,
);
