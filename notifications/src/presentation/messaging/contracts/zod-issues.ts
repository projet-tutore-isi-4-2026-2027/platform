import type { z } from 'zod';

/** Paths and messages only: never the received values (they contain the code). */
export function describeIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('; ');
}
