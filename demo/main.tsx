import {AppShell} from '@astryxdesign/core/AppShell';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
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

function Demo() {
  useHoloPointer();
  const [tab, setTab] = useState('cards');
  const [name, setName] = useState('Andromeda');
  const [on, setOn] = useState(true);

  return (
    <AppShell height="auto">
      <div className="page">
        <div className="section">
          <Heading level={1}>Holo theme</Heading>
          <TabList value={tab} onChange={setTab} hasDivider>
            <Tab value="cards" label="Cards" />
            <Tab value="controls" label="Controls" />
            <Tab value="progress" label="Progress" />
          </TabList>
        </div>

        <section className="section">
          <div className="cards">
            <Card variant="holo" data-testid="card">
              <div className="tall">
                <Heading level={2}>Spiral galaxy</Heading>
                <Text color="secondary">
                  A plain card with the holo variant. Move the pointer across
                  it and the colours follow.
                </Text>
              </div>
            </Card>
            <ClickableCard
              variant="holo"
              label="Open the star chart"
              onClick={() => {}}
              data-testid="clickable">
              <div className="tall">
                <Heading level={2}>Star chart</Heading>
                <Text color="secondary">
                  A clickable card. It keeps its hover, press and focus states.
                </Text>
              </div>
            </ClickableCard>
            <Card data-testid="plain">
              <div className="tall">
                <Heading level={2}>Quiet space</Heading>
                <Text color="secondary">
                  The default card has no foil, so it stays out of the way.
                </Text>
              </div>
            </Card>
          </div>
          <Card variant="holo" height={140} data-testid="fixed">
            <div className="scroller" tabIndex={0} role="group" aria-label="Log">
              {Array.from({length: 12}, (_, index) => (
                <div key={index}>
                  <Text>Observation {index + 1}: clear sky, steady signal.</Text>
                </div>
              ))}
            </div>
          </Card>
        </section>

        <section className="section">
          <Heading level={2}>Controls</Heading>
          <div className="row">
            <Button variant="primary" label="Launch" />
            <Button variant="primary" size="lg" label="Start the observation" />
            <Button variant="primary" label="Disabled" isDisabled />
            <Button variant="primary" label="Loading" isLoading />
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
          <div className="cards">
            <TextInput label="Object name" value={name} onChange={setName} />
            <Switch label="Track automatically" value={on} onChange={setOn} />
          </div>
        </section>

        <section className="section">
          <Heading level={2}>Progress</Heading>
          <div className="stack">
            <ProgressBar label="Calibration" value={8} hasValueLabel />
            <ProgressBar label="Exposure" value={46} hasValueLabel />
            <ProgressBar label="Transfer" value={94} hasValueLabel />
            <ProgressBar label="Disabled" value={60} isDisabled />
          </div>
        </section>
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
