import { useEffect, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

/** Counts from 0 up to `target` with an ease-out curve (instantly with reduced motion). */
export function useCountUp(target: number, durationMs = 900, delayMs = 0): number {
  const reducedMotion = useReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame = 0;
    let startedAt: number | null = null;
    const timer = setTimeout(() => {
      const tick = (now: number) => {
        startedAt ??= now;
        const progress = reducedMotion ? 1 : Math.min(1, (now - startedAt) / durationMs);
        const eased = 1 - (1 - progress) ** 3;
        setValue(Math.round(target * eased));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, delayMs);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [target, durationMs, delayMs, reducedMotion]);

  return value;
}
