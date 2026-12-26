import { useState } from 'react';
import type { z } from 'zod';

import { toFieldErrors, type FieldErrors } from '@/features/profile/schema';

/**
 * Minimal form state: raw values, per-field errors, and schema validation.
 * Editing a field clears its error so feedback never goes stale.
 */
export function useFormState<T extends object>(initial: () => T) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors<T>>({});

  const setField = <K extends keyof T>(key: K, value: T[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  /** Returns the parsed output, or `null` after recording field errors. */
  const validate = <S extends z.ZodType>(schema: S): z.output<S> | null => {
    const result = schema.safeParse(values);
    if (!result.success) {
      setErrors(toFieldErrors<T>(result.error));
      return null;
    }
    setErrors({});
    return result.data;
  };

  const reset = (next: T) => {
    setValues(next);
    setErrors({});
  };

  return { values, errors, setField, validate, reset };
}
