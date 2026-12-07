/** Stops the browser from stepping a focused number box when the mouse wheel scrolls over it. */
export function installNumberWheelGuard(target: Document = document) {
  const onWheel = (event: WheelEvent) => {
    const el = event.target;
    if (el instanceof HTMLInputElement && el.type === 'number' && el === target.activeElement) el.blur();
  };
  target.addEventListener('wheel', onWheel, { capture: true, passive: true });
  return () => target.removeEventListener('wheel', onWheel, { capture: true });
}
