import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/**
 * Runs `check` when the app returns to the foreground, at most once per `minIntervalMs`, and (unless `onLaunch` is
 * false) once on mount. A check that throws or rejects is logged and forgotten: these are background chores that must
 * never take the app down.
 */
export function useForegroundCheck(
  check: () => unknown,
  { minIntervalMs, onLaunch = true }: { minIntervalMs: number; onLaunch?: boolean },
) {
  const last = useRef<number | null>(null);
  const latest = useRef(check);
  latest.current = check;

  useEffect(() => {
    const run = () => {
      last.current = Date.now();
      Promise.resolve()
        .then(() => latest.current())
        .catch((e) => console.warn('Background check failed:', e?.message ?? e));
    };
    if (onLaunch) run();

    let previous = AppState.currentState;
    const sub = AppState.addEventListener('change', (next) => {
      const cameBack = next === 'active' && previous !== 'active';
      previous = next;
      if (!cameBack) return;
      if (last.current !== null && Date.now() - last.current < minIntervalMs) return;
      run();
    });
    return () => sub.remove();
  }, [minIntervalMs, onLaunch]);
}
