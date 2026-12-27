import { ApiError, type FieldProblem } from './api';
import { fieldProblemText, statusErrorText } from './error-text';

export type FieldErrors = Partial<Record<string, string>>;

/** What a form has to show after it could not be sent. */
export interface Failure {
  fieldErrors: FieldErrors;
  formError?: string;
}

export const NO_FAILURE: Failure = { fieldErrors: {} };

// A field can break several rules at once; the first one is enough to act on.
function byField(fields: readonly string[], problems: FieldProblem[]): FieldErrors {
  const known = problems.filter(({ field }) => fields.includes(field)).reverse();
  return Object.fromEntries(known.map((problem) => [problem.field, fieldProblemText(problem)]));
}

/** Errors go under their fields; only when none belongs to a field does the form say one. */
export function toFailure(
  fields: readonly string[],
  error: unknown,
  texts: Parameters<typeof statusErrorText>[1],
): Failure {
  const fieldErrors = error instanceof ApiError ? byField(fields, error.fieldErrors) : {};
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };
  return { fieldErrors, formError: statusErrorText(error, texts) };
}
