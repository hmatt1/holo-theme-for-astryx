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

const move = (x: number, y: number, target = card, pointerType = 'mouse') =>
  target.dispatchEvent(
    new window.PointerEvent('pointermove', {
      bubbles: true,
      clientX: x,
      clientY: y,
      pointerType,
    }) as unknown as Event,
  );

const flush = () => {
  for (const frame of frames.splice(0)) frame();
};

const position = () => [
  card.style.getPropertyValue('--holo-x'),
  card.style.getPropertyValue('--holo-y'),
];

beforeEach(() => {
  window = new Window();
  frames = [];
  measured = 0;
  reduced = false;
  Object.assign(window, {
    requestAnimationFrame: (callback: () => void) => frames.push(callback),
    cancelAnimationFrame: () => frames.splice(0),
    matchMedia: () => ({
      get matches() {
        return reduced;
      },
      addEventListener() {},
      removeEventListener() {},
    }),
  });
  const document = window.document as unknown as Document;
  document.body.innerHTML =
    '<div class="astryx-card" data-variant="holo"><p>Text</p></div><main></main>';
  card = document.querySelector<HTMLElement>('.astryx-card')!;
  card.getBoundingClientRect = () => {
    measured++;
    return {left: 100, top: 100, width: 200, height: 400} as DOMRect;
  };
  stop = trackHoloPointer(document);
});

afterEach(() => stop());

test('maps the pointer to -1..1 across the card', () => {
  move(100, 500, card.querySelector('p')!);
  flush();
  assert.deepEqual(position(), ['-1.000', '1.000']);
});

test('writes once per frame and measures once per visit', () => {
  for (let x = 110; x < 160; x++) move(x, 200);
  assert.equal(frames.length, 1);
  flush();
  move(200, 300);
  flush();
  assert.equal(measured, 1);
  window.dispatchEvent(new window.Event('scroll'));
  move(210, 300);
  flush();
  assert.equal(measured, 2);
});

test('clears the position when the pointer leaves or tracking stops', () => {
  move(150, 200);
  flush();
  move(0, 0, card.ownerDocument.querySelector('main')!);
  assert.deepEqual(position(), ['', '']);
  move(150, 200);
  flush();
  stop();
  assert.deepEqual(position(), ['', '']);
  move(150, 200);
  assert.equal(frames.length, 0);
});

test('ignores touch and reduced motion', () => {
  move(150, 200, card, 'touch');
  reduced = true;
  move(150, 200);
  assert.equal(frames.length, 0);
});
