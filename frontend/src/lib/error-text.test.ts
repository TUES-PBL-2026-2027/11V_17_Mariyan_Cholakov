import { describe, expect, it } from 'vitest';
import { ApiError, NETWORK_ERROR_STATUS } from './api';
import { errorText, fieldProblemText, statusErrorText } from './error-text';

const UNKNOWN = 'Something went wrong. Try again.';

describe('errorText', () => {
  it.each([
    ["the API's detail", new ApiError(409, { detail: 'The game is full.' }), 'The game is full.'],
    [
      "the API's detail as a sentence",
      new ApiError(409, { detail: 'This game is full' }),
      'This game is full.',
    ],
    [
      'a text of its own when no answer arrived',
      new ApiError(NETWORK_ERROR_STATUS, { title: 'Server unreachable' }),
      "Can't reach the server. Check your connection and try again.",
    ],
    ['the generic text without a detail', new ApiError(500, {}), UNKNOWN],
    ['the generic text for anything else', new TypeError('x is undefined'), UNKNOWN],
  ])('gives %s', (_, error, expected) => {
    expect(errorText(error)).toBe(expected);
  });
});

describe('fieldProblemText', () => {
  it.each([
    ['NotBlank', 'Fill this in.'],
    ['Email', 'Enter a valid email address.'],
    ['Size', 'This is too short or too long.'],
    ['MaxBytes', 'This is too long.'],
    ['typeMismatch', "This isn't in the right format."],
    ['SomethingNew', 'the server message'],
    ['toString', 'the server message'],
  ])('words the code %s', (code, expected) => {
    expect(fieldProblemText({ field: 'x', code, message: 'the server message' })).toBe(expected);
  });
});

describe('field texts', () => {
  const problem = (field: string, code: string) => ({ field, code, message: 'from the server' });

  it('names the fix where the field has its own text', () => {
    expect(fieldProblemText(problem('password', 'Size'))).toBe('Use at least 8 characters.');
  });

  it('falls back to the text shared by all fields', () => {
    expect(fieldProblemText(problem('email', 'Size'))).toBe('This is too short or too long.');
  });

  it('is not misled by names that every object has', () => {
    expect(fieldProblemText(problem('constructor', 'name'))).toBe('from the server');
  });
});

describe('statusErrorText', () => {
  it('prefers the text of the status and else the server detail', () => {
    const refused = new ApiError(401, { detail: 'Server sentence' });

    expect(statusErrorText(refused, { 401: 'errors.credentials' })).toBe(
      'Wrong email or password.',
    );
    expect(statusErrorText(refused, {})).toBe('Server sentence.');
  });
});
