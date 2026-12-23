import { ApiError, NETWORK_ERROR_STATUS, type FieldProblem } from './api';
import { t } from './messages';

type MessageKey = Parameters<typeof t>[0];

// A Map, because the code comes from the server and must not reach Object.prototype.
const FIELD_TEXTS = new Map<string, MessageKey>([
  ['NotBlank', 'errors.field.required'],
  ['NotNull', 'errors.field.required'],
  ['Email', 'errors.field.email'],
  ['Size', 'errors.field.size'],
  ['MaxBytes', 'errors.field.tooLong'],
  ['Min', 'errors.field.range'],
  ['Max', 'errors.field.range'],
  ['Pattern', 'errors.field.format'],
  ['typeMismatch', 'errors.field.format'],
]);

/** A sentence for the player. An ApiError's message is not one, only its detail is. */
export function errorText(error: unknown): string {
  if (!(error instanceof ApiError)) return t('errors.unknown');
  if (error.status === NETWORK_ERROR_STATUS) return t('errors.network');
  return error.detail ?? t('errors.unknown');
}

export function fieldProblemText({ code, message }: FieldProblem): string {
  const key = FIELD_TEXTS.get(code);
  return key ? t(key) : message;
}
