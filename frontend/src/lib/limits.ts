/** The longest name the backend accepts. */
export const NAME_MAX_LENGTH = 60;

/** The levels the backend accepts, lowest first. */
export const NTRP_MIN = 2.5;
export const NTRP_MAX = 5;
export const NTRP_LEVELS = [NTRP_MIN, 3, 3.5, 4, 4.5, NTRP_MAX] as const;
export const NTRP_STEP = 0.5;

/** The longest name and description of a group the backend accepts. */
export const GROUP_NAME_MAX_LENGTH = 80;
export const GROUP_DESCRIPTION_MAX_LENGTH = 300;

/** The longest note on a game the backend accepts. */
export const NOTE_MAX_LENGTH = 300;

/** The rated matches it takes to be ranked. The backend decides; this is only for saying so. */
export const PROVISIONAL_MATCHES = 3;
