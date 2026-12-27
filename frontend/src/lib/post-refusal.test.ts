import { describe, expect, it } from 'vitest';
import { ApiError } from './api';
import { toPostFailure } from './post-refusal';

const refusal = (status: number, detail: string) => new ApiError(status, { detail });

describe('toPostFailure', () => {
  it.each([
    [400, 'A game must start in the future', 'startsAt'],
    [400, 'A game can be posted at most 30 days ahead', 'startsAt'],
    [400, 'A game must end after it starts', 'startsAt'],
    [400, 'A game cannot be longer than an hour', 'startsAt'],
    [409, 'You already have a game at that time', 'startsAt'],
    [400, 'Club 999999 does not exist', 'clubId'],
    [404, 'This group does not exist', 'groupId'],
  ])('puts a %i "%s" under %s', (status, detail, field) => {
    const failure = toPostFailure(refusal(status, detail));

    expect(failure).toEqual({ fieldErrors: { [field]: `${detail}.` } });
  });

  it('puts an invalid note under the note', () => {
    const errors = [{ field: 'note', code: 'Size', message: 'size must be between 0 and 300' }];

    const failure = toPostFailure(new ApiError(400, { errors }));

    expect(failure.fieldErrors).toEqual({ note: 'Use 300 characters or fewer.' });
    expect(failure.formError).toBeUndefined();
  });

  it('leaves a sentence it does not know to the whole form', () => {
    const failure = toPostFailure(refusal(400, 'The lowest level cannot be above the highest'));

    expect(failure).toEqual({
      fieldErrors: {},
      formError: 'The lowest level cannot be above the highest.',
    });
  });
});
