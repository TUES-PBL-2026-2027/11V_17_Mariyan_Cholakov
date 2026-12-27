import { ApiError, NETWORK_ERROR_STATUS, type FieldProblem } from './api';
import { findMessage, t } from './messages';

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

// The server writes most of its sentences without a full stop.
function asSentence(text: string): string {
  return /[.?!]$/.test(text) ? text : `${text}.`;
}

/** A sentence for the player. An ApiError's message is not one, only its detail is. */
export function errorText(error: unknown): string {
  if (!(error instanceof ApiError)) return t('errors.unknown');
  if (error.status === NETWORK_ERROR_STATUS) return t('errors.network');
  return error.detail ? asSentence(error.detail) : t('errors.unknown');
}

/** The sentence of a status is preferred over the server's, so that it can be translated. */
export function statusErrorText(error: unknown, texts: Partial<Record<number, MessageKey>>) {
  const key = error instanceof ApiError ? texts[error.status] : undefined;
  return key ? t(key) : errorText(error);
}

/** A field's own text names the fix, which the text shared by all fields cannot. */
export function fieldProblemText({ field, code, message }: FieldProblem): string {
  const own = findMessage(`errors.fields.${field}.${code}`);
  if (own) return own;
  const key = FIELD_TEXTS.get(code);
  return key ? t(key) : message;
}
