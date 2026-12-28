package bg.deuce.match.domain;

/** Why a player says the entered score is not right. */
public enum DisputeReason {
  WRONG_SCORE,
  DIDNT_PLAY,
  /** Only on disputes raised before the players settled them; a new one is refused. */
  OTHER
}
