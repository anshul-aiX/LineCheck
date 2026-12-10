import { useRef, type PointerEvent, type MouseEvent } from 'react';

/** Press once to act once. Keep holding and it repeats, getting faster. */
export function useHold(action: () => void) {
  const latest = useRef(action);
  latest.current = action;
  const timer = useRef<number | undefined>(undefined);

  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  };
  const start = () => {
    stop();
    latest.current();
    let delay = 420;
    const tick = () => {
      latest.current();
      delay = Math.max(40, delay * 0.78);
      timer.current = window.setTimeout(tick, delay);
    };
    timer.current = window.setTimeout(tick, delay);
  };

  return {
    className: 'hold',
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      start();
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onBlur: stop,
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    // Keyboard use (Enter or Space) has no pointer, so it acts once on click.
    onClick: (e: MouseEvent) => { if (e.detail === 0) latest.current(); },
  };
}
