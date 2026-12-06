/**
 * Moves the light on holo cards.
 *
 * The theme moves its foil with `transform`, from two custom properties. This
 * module only sets them: `--holo-x` and `--holo-y`, from -1 to 1 across the
 * card. A card under a mouse is lit where the mouse is. Every other card is
 * lit by where it is on the screen, so scrolling sweeps the light over it.
 * That is what moves the foil on a phone.
 *
 * It listens once per root, measures once at the start and then only after a
 * pointer, scroll or resize event, and writes at most once per frame.
 */

const CARD = '.astryx-card[data-variant="holo"]';
const PROPERTIES = ['--holo-x', '--holo-y', '--holo-duration'];
// How fast the foil catches up with a mouse or a scroll. Without it, the
// theme's own slow ease applies, which suits a light that is settling.
const FOLLOW = '160ms';
// While a card scrolls past, its light also moves this far sideways for each
// step down, so it crosses the foil's stripes rather than sliding along them.
const DRIFT = 0.6;

const clamp = (value: number) => Math.min(1, Math.max(-1, value));

/**
 * Starts tracking every holo card inside `root`. A card added later is picked
 * up at the next pointer, scroll or resize event. Returns a function that
 * stops it.
 */
export function trackHoloPointer(
  root: Document | HTMLElement = document,
): () => void {
  const isDocument = 'documentElement' in root;
  const view = (isDocument ? root : root.ownerDocument).defaultView;
  if (!view) return () => {};

  const reducedMotion = view.matchMedia('(prefers-reduced-motion: reduce)');
  /** The card under the mouse. */
  let held: HTMLElement | null = null;
  let clientX = 0;
  let clientY = 0;
  /** The cards that are not held need their light from the screen. */
  let stale = true;
  let followScroll = false;
  let frame = 0;

  const cardAt = (target: EventTarget | null) =>
    target instanceof view.Element ? target.closest<HTMLElement>(CARD) : null;

  const light = (card: HTMLElement, x: number, y: number, follow: boolean) => {
    card.style.setProperty('--holo-x', clamp(x).toFixed(3));
    card.style.setProperty('--holo-y', clamp(y).toFixed(3));
    if (follow) card.style.setProperty('--holo-duration', FOLLOW);
    else card.style.removeProperty('--holo-duration');
  };

  /** Lights a card where the client point (x, y) falls on it. */
  const lightAt = (
    card: HTMLElement,
    rect: DOMRect,
    x: number,
    y: number,
    follow: boolean,
  ) => {
    if (!rect.width || !rect.height) return;
    light(
      card,
      ((x - rect.left) / rect.width) * 2 - 1,
      ((y - rect.top) / rect.height) * 2 - 1,
      follow,
    );
  };

  const paint = () => {
    frame = 0;
    // Measure every card before writing to any, so layout runs once.
    const heldRect = held?.getBoundingClientRect();
    if (stale) {
      const height = view.innerHeight;
      const seen = [...root.querySelectorAll<HTMLElement>(CARD)]
        .filter(card => card !== held)
        .map(card => [card, card.getBoundingClientRect()] as const)
        .filter(([, box]) => box.bottom > 0 && box.top < height);
      for (const [card, box] of seen) {
        // From -1 as the card comes in at the bottom of the screen, lit from
        // above, to 1 as it leaves at the top.
        const y = (height - box.top - box.bottom) / (height + box.height);
        light(card, y * DRIFT, y, followScroll);
      }
      stale = false;
      followScroll = false;
    }
    if (held && heldRect) lightAt(held, heldRect, clientX, clientY, true);
  };

  const schedule = () => {
    frame ||= view.requestAnimationFrame(paint);
  };

  const onPoint = (event: Event) => {
    const {target, pointerType, clientX: x, clientY: y} = event as PointerEvent;
    // A finger that touches a card is usually starting a scroll, and the
    // scroll moves the light. Following the finger first shows as a twitch.
    if (pointerType === 'touch' || reducedMotion.matches) return;
    const next = cardAt(target);
    if (!next && !held) return;
    if (next !== held) {
      // The card the pointer left settles back to the screen's light.
      stale = true;
      held = next;
    }
    clientX = x;
    clientY = y;
    schedule();
  };

  // A tap puts the light under the finger, where it stays until a scroll.
  const onTap = (event: Event) => {
    const {target, pointerType, clientX: x, clientY: y} = event as PointerEvent;
    if (pointerType !== 'touch' || reducedMotion.matches) return;
    const card = cardAt(target);
    if (card) lightAt(card, card.getBoundingClientRect(), x, y, false);
  };

  const onLeave = () => {
    if (!held) return;
    held = null;
    stale = true;
    schedule();
  };

  const relight = (follow: boolean) => {
    if (reducedMotion.matches) return;
    stale = true;
    followScroll = follow;
    schedule();
  };
  const onScroll = () => relight(true);
  const onResize = () => relight(false);

  const clear = () => {
    if (frame) view.cancelAnimationFrame(frame);
    frame = 0;
    held = null;
    for (const card of root.querySelectorAll<HTMLElement>(CARD)) {
      for (const property of PROPERTIES) card.style.removeProperty(property);
    }
  };

  const onMotionChange = () => {
    if (reducedMotion.matches) clear();
    else relight(false);
  };

  const passive = {passive: true};
  const scroll = {passive: true, capture: true};
  // `pointerleave` does not bubble, so this one fires when the pointer leaves
  // the root itself, including for another window.
  const edge = isDocument ? root.documentElement : root;

  root.addEventListener('pointermove', onPoint, passive);
  // After a scroll the browser sends this, and not a move, for the card that
  // is now under a mouse that has not moved.
  root.addEventListener('pointerover', onPoint, passive);
  root.addEventListener('pointerup', onTap, passive);
  edge.addEventListener('pointerleave', onLeave, passive);
  view.addEventListener('scroll', onScroll, scroll);
  view.addEventListener('resize', onResize, passive);
  reducedMotion.addEventListener('change', onMotionChange);
  relight(false);

  return () => {
    root.removeEventListener('pointermove', onPoint);
    root.removeEventListener('pointerover', onPoint);
    root.removeEventListener('pointerup', onTap);
    edge.removeEventListener('pointerleave', onLeave);
    view.removeEventListener('scroll', onScroll, scroll);
    view.removeEventListener('resize', onResize);
    reducedMotion.removeEventListener('change', onMotionChange);
    clear();
  };
}
