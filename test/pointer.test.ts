import assert from 'node:assert/strict';
import {afterEach, beforeEach, test} from 'node:test';
import {Window} from 'happy-dom';
import {trackHoloPointer} from '../src/pointer.ts';

let window: Window;
let card: HTMLElement;
let stop: () => void;
let frames: (() => void)[];
let measured: number;
let reduced: boolean;
let top: number;
let onMotionChange: () => void;

// Where the screen lights the card at the start: its centre is at 300 of
// 1000, and x is y times the helper's sideways drift.
const REST = ['0.171', '0.286'];

const point = (
  type: string,
  x: number,
  y: number,
  target = card,
  pointerType = 'mouse',
) =>
  target.dispatchEvent(
    new window.PointerEvent(type, {
      bubbles: true,
      clientX: x,
      clientY: y,
      pointerType,
    }) as unknown as Event,
  );

const move = (x: number, y: number, target = card) =>
  point('pointermove', x, y, target);

const flush = () => {
  for (const frame of frames.splice(0)) frame();
};

const duration = () => card.style.getPropertyValue('--holo-duration');

const position = () => [
  card.style.getPropertyValue('--holo-x'),
  card.style.getPropertyValue('--holo-y'),
];

beforeEach(() => {
  window = new Window();
  frames = [];
  measured = 0;
  reduced = false;
  top = 100;
  Object.assign(window, {
    innerHeight: 1000,
    requestAnimationFrame: (callback: () => void) => frames.push(callback),
    cancelAnimationFrame: () => frames.splice(0),
    matchMedia: () => ({
      get matches() {
        return reduced;
      },
      addEventListener(_type: string, listener: () => void) {
        onMotionChange = listener;
      },
      removeEventListener() {},
    }),
  });
  const document = window.document as unknown as Document;
  document.body.innerHTML =
    '<div class="astryx-card" data-variant="holo"><p>Text</p></div><main></main>';
  card = document.querySelector<HTMLElement>('.astryx-card')!;
  card.getBoundingClientRect = () => {
    measured++;
    return {left: 100, top, bottom: top + 400, width: 200, height: 400} as DOMRect;
  };
  stop = trackHoloPointer(document);
  flush();
  measured = 0;
});

afterEach(() => stop());

test('maps the pointer to -1..1 across the card', () => {
  move(100, 500, card.querySelector('p')!);
  flush();
  assert.deepEqual(position(), ['-1.000', '1.000']);
});

test('writes once per frame, with one measurement', () => {
  for (let x = 110; x < 160; x++) move(x, 200);
  assert.equal(frames.length, 1);
  flush();
  assert.equal(measured, 1);
});

test('lights a card by where it is on the screen', () => {
  assert.deepEqual(position(), REST);
  assert.equal(duration(), '', 'settles slowly when nothing is moving');
  top = 300;
  window.dispatchEvent(new window.Event('scroll'));
  flush();
  assert.deepEqual(position(), ['0.000', '0.000']);
  assert.equal(duration(), '160ms', 'keeps up with the scroll');
  top = 1000;
  window.dispatchEvent(new window.Event('scroll'));
  flush();
  assert.deepEqual(position(), ['0.000', '0.000'], 'off screen: left alone');
});

test('hears a scroll inside a nested scroller', () => {
  top = 300;
  // Scroll events do not bubble.
  card.ownerDocument.querySelector('main')!.dispatchEvent(
    new window.Event('scroll') as unknown as Event,
  );
  flush();
  assert.deepEqual(position(), ['0.000', '0.000']);
});

test('follows a mouse closely, then settles back when it leaves', () => {
  move(150, 200);
  flush();
  assert.deepEqual(position(), ['-0.500', '-0.500']);
  assert.equal(duration(), '160ms');
  move(0, 0, card.ownerDocument.querySelector('main')!);
  flush();
  assert.deepEqual(position(), REST);
  assert.equal(duration(), '');
  move(1, 1, card.ownerDocument.querySelector('main')!);
  assert.equal(frames.length, 0, 'no work while no card is involved');
});

test('settles back when the mouse leaves the window', () => {
  move(150, 200);
  flush();
  card.ownerDocument.documentElement.dispatchEvent(
    new window.PointerEvent('pointerleave') as unknown as Event,
  );
  flush();
  assert.deepEqual(position(), REST);
});

test('stays on the mouse while the card scrolls under it', () => {
  move(200, 300);
  flush();
  assert.deepEqual(position(), ['0.000', '0.000']);
  top = 200;
  window.dispatchEvent(new window.Event('scroll'));
  flush();
  assert.deepEqual(position(), ['0.000', '-0.500']);
});

test('leaves the light alone when a finger starts a scroll', () => {
  point('pointerdown', 250, 200, card, 'touch');
  point('pointermove', 250, 190, card, 'touch');
  point('pointercancel', 250, 190, card, 'touch');
  assert.equal(frames.length, 0);
  assert.deepEqual(position(), REST);
});

test('eases to a tap and stays there until the next scroll', () => {
  point('pointerup', 250, 200, card, 'touch');
  assert.deepEqual(position(), ['0.500', '-0.500']);
  assert.equal(duration(), '');
  window.dispatchEvent(new window.Event('scroll'));
  flush();
  assert.deepEqual(position(), REST);
});

test('clears the position when tracking stops', () => {
  move(150, 200);
  flush();
  stop();
  assert.deepEqual(position(), ['', '']);
  assert.equal(duration(), '');
  move(150, 200);
  window.dispatchEvent(new window.Event('scroll'));
  assert.equal(frames.length, 0);
});

test('does nothing with reduced motion, and resumes without it', () => {
  reduced = true;
  onMotionChange();
  assert.deepEqual(position(), ['', '']);
  move(150, 200);
  point('pointerup', 250, 200, card, 'touch');
  window.dispatchEvent(new window.Event('scroll'));
  assert.equal(frames.length, 0);
  assert.deepEqual(position(), ['', '']);
  reduced = false;
  onMotionChange();
  flush();
  assert.deepEqual(position(), REST);
});
