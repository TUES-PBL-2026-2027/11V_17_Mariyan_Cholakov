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

/** The longest note on a dispute the backend accepts. */
export const DISPUTE_COMMENT_MAX_LENGTH = 300;

/** The rated matches it takes to be ranked. The backend decides; this is only for saying so. */
export const PROVISIONAL_MATCHES = 3;

/*
 * The numbers of a set, for the keypad and for filling in what follows from the loser's points.
 * Whether a score is possible is for the backend alone to say.
 */
export const MAX_SETS = 3;
export const SETS_TO_WIN = 2;
export const GAMES_IN_TIEBREAK_SET = [7, 6] as const;
export const MAX_GAMES_IN_SET = 7;
export const TIEBREAK_POINTS = 7;
export const MATCH_TIEBREAK_POINTS = 10;
export const MIN_POINT_LEAD = 2;
/** The most points a side can have in a tiebreak; the backend refuses more. */
export const TIEBREAK_POINTS_MAX = 99;
/** How long after a game starts its score can still be entered; only for saying so. */
export const RESULT_ENTRY_DAYS = 7;
/** How far back a past result can be dated: a day inside what the backend takes, at any hour. */
export const PAST_RESULT_DAYS_BACK = 364;
/** How long a score waits for an answer before it counts; only for saying so. */
export const AUTO_CONFIRM_HOURS = 48;

/** What the backend takes for a tournament and its draw, for the fields that ask for them. */
export const TOURNAMENT_NAME_MAX_LENGTH = 80;
export const TOURNAMENT_DAYS_AHEAD = 365;
export const COURT_LABEL_MAX_LENGTH = 30;
export const COURT_COUNTS = [1, 2, 3, 4, 5, 6, 7, 8];
export const MATCH_LENGTHS = [60, 90, 120];
