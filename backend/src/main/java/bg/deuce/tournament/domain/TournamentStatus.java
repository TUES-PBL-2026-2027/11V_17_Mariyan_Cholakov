package bg.deuce.tournament.domain;

/** Entries are open, then the draw is played, then every match is decided. */
public enum TournamentStatus {
  OPEN,
  RUNNING,
  FINISHED
}
