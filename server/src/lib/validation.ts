import type { z } from 'zod';

import { ApiError } from '../middleware/error-handler.js';

/**
 * Validates untrusted input against a schema. On failure, throws a 400 that
 * names the offending fields but never echoes their values (they may be
 * personal or health data).
 */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const fields = [
    ...new Set(
      result.error.issues.flatMap((issue) => {
        const path = issue.path.join('.');
        // Name rejected unknown keys (keys are field names, not user values).
        if (issue.code === 'unrecognized_keys') {
          return issue.keys.map((key) => (path ? `${path}.${key}` : key));
        }
        return [path || '(root)'];
      }),
    ),
  ];
  throw new ApiError(400, 'VALIDATION_ERROR', `Invalid request: ${fields.slice(0, 10).join(', ')}`);
}
