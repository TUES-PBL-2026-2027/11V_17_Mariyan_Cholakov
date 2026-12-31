// Only the keys that move the focus: typing on a phone's keyboard must not count.
const movesFocus = (key: string) => key === 'Tab' || key.startsWith('Arrow');

/** Marks the page while it is being used from a keyboard, until the next tap or click. */
export function followInput() {
  const root = document.documentElement;
  const onKey = (event: KeyboardEvent) => {
    if (movesFocus(event.key)) root.dataset.keyboard = '';
  };
  const onPointer = () => delete root.dataset.keyboard;
  addEventListener('keydown', onKey, true);
  addEventListener('pointerdown', onPointer, true);
  return () => {
    removeEventListener('keydown', onKey, true);
    removeEventListener('pointerdown', onPointer, true);
  };
}
