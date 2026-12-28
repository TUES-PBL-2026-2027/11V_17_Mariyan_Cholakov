package bg.deuce.tournament.domain;

/** A match's place in a draw; both numbers start at 1. */
public record BracketPosition(int round, int position) {

  /** In elimination, where the winner of this match goes. */
  public BracketPosition next() {
    return new BracketPosition(round + 1, (position + 1) / 2);
  }

  /** In elimination, whether the winner of this match becomes the next one's first player. */
  public boolean feedsFirstPlayer() {
    return position % 2 == 1;
  }
}
