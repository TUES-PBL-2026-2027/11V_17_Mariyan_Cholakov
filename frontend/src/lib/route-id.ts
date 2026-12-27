const POSITIVE_WHOLE_NUMBER = /^[1-9]\d*$/;

/** An id from the address, which can say anything, or null when it cannot be one. */
export function toId(text: string): number | null {
  const id = Number(text);
  return POSITIVE_WHOLE_NUMBER.test(text) && Number.isSafeInteger(id) ? id : null;
}
