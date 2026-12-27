/** The longest name the backend accepts. */
export const NAME_MAX_LENGTH = 60;

/** The levels the backend accepts, lowest first. */
export const NTRP_MIN = 2.5;
export const NTRP_MAX = 5;
export const NTRP_LEVELS = [NTRP_MIN, 3, 3.5, 4, 4.5, NTRP_MAX] as const;
