import { useCallback, useEffect, useRef, useState } from "react";

/** Long enough to read "Saved" on a button that stays on the page. */
const STAYS_MS = 1800;
/** Shorter, for a dialog waiting to close behind its button. */
const CLOSES_MS = 900;
/** A closing dialog fades: its button keeps its words until it's gone. */
const FADES_MS = 500;

/**
 * The moment after a button's job is done, for Button's `isDone`: `show()`
 * starts it, and `show(close)` runs `close` when it ends. Call `clear()`
 * when a dialog is dismissed by hand, so it isn't closed a second time.
 */
export function useDone() {
  const [isDone, setIsDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const clear = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsDone(false), FADES_MS);
  }, []);

  const show = useCallback(
    (then?: () => void) => {
      clearTimeout(timer.current);
      setIsDone(true);
      timer.current = setTimeout(
        () => {
          if (!then) return setIsDone(false);
          clear();
          then();
        },
        then ? CLOSES_MS : STAYS_MS,
      );
    },
    [clear],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  return { isDone, show, clear };
}
