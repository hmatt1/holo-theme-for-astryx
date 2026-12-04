/**
 * Makes holo cards follow the pointer.
 *
 * The theme moves its foil with `transform`, from two custom properties. This
 * module only sets them: `--holo-x` and `--holo-y`, from -1 to 1 across the
 * card under the pointer. It listens once per root, measures a card when the
 * pointer enters it (and again after a scroll or resize), and writes at most
 * once per frame.
 */

const CARD = '.astryx-card[data-variant="holo"]';

const clamp = (value: number) => Math.min(1, Math.max(-1, value));

/**
 * Starts tracking every holo card inside `root`, including cards added later.
 * Returns a function that stops it.
 */
export function trackHoloPointer(
  root: Document | HTMLElement = document,
): () => void {
  const isDocument = 'documentElement' in root;
  const view = (isDocument ? root : root.ownerDocument).defaultView;
  if (!view) return () => {};

  const reducedMotion = view.matchMedia('(prefers-reduced-motion: reduce)');
  let card: HTMLElement | null = null;
  let rect: DOMRect | null = null;
  let clientX = 0;
  let clientY = 0;
  let frame = 0;

  const release = () => {
    if (frame) view.cancelAnimationFrame(frame);
    frame = 0;
    card?.style.removeProperty('--holo-x');
    card?.style.removeProperty('--holo-y');
    card = null;
    rect = null;
  };

  const paint = () => {
    frame = 0;
    if (!card) return;
    rect ??= card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = clamp(((clientX - rect.left) / rect.width) * 2 - 1);
    const y = clamp(((clientY - rect.top) / rect.height) * 2 - 1);
    card.style.setProperty('--holo-x', x.toFixed(3));
    card.style.setProperty('--holo-y', y.toFixed(3));
  };

  const onMove = (event: Event) => {
    const {pointerType, target, clientX: x, clientY: y} = event as PointerEvent;
    if (pointerType === 'touch' || reducedMotion.matches) return;
    const next =
      target instanceof view.Element
        ? target.closest<HTMLElement>(CARD)
        : null;
    if (next !== card) {
      release();
      card = next;
    }
    if (!card) return;
    clientX = x;
    clientY = y;
    frame ||= view.requestAnimationFrame(paint);
  };

  const remeasure = () => {
    rect = null;
  };
  const onMotionChange = () => {
    if (reducedMotion.matches) release();
  };

  const passive = {passive: true};
  const scroll = {passive: true, capture: true};
  // `pointerleave` does not bubble, so this one fires when the pointer leaves
  // the root itself, including for another window.
  const edge = isDocument ? root.documentElement : root;

  root.addEventListener('pointermove', onMove, passive);
  edge.addEventListener('pointerleave', release, passive);
  view.addEventListener('scroll', remeasure, scroll);
  view.addEventListener('resize', remeasure, passive);
  reducedMotion.addEventListener('change', onMotionChange);

  return () => {
    root.removeEventListener('pointermove', onMove);
    edge.removeEventListener('pointerleave', release);
    view.removeEventListener('scroll', remeasure, scroll);
    view.removeEventListener('resize', remeasure);
    reducedMotion.removeEventListener('change', onMotionChange);
    release();
  };
}
