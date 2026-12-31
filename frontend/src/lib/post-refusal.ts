import { ApiError } from './api';
import { errorText } from './error-text';
import { toFailure, type Failure } from './form-failure';

// Most refusals of a game carry only a sentence, so it is what says which field is meant.
const SENTENCE_FIELDS = new Map([
  ['A game must start in the future', 'startsAt'],
  ['A game can be posted at most 30 days ahead', 'startsAt'],
  ['A game must end after it starts', 'startsAt'],
  ['A game cannot be longer than 3 hours', 'startsAt'],
  ['You already have a game at that time', 'startsAt'],
  ['This group does not exist', 'groupId'],
]);
const MISSING_CLUB = /^Club \d+ does not exist$/;

function refusedField(error: unknown): string | undefined {
  if (!(error instanceof ApiError) || !error.detail) return undefined;
  return MISSING_CLUB.test(error.detail) ? 'clubId' : SENTENCE_FIELDS.get(error.detail);
}

/** Why a game was not posted: under the field it is about, or else for the whole form. */
export function toPostFailure(error: unknown): Failure {
  const field = refusedField(error);
  if (field) return { fieldErrors: { [field]: errorText(error) } };
  return toFailure(['note'], error, {});
}
