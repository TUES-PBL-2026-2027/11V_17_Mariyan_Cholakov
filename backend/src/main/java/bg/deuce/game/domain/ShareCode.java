package bg.deuce.game.domain;

import bg.deuce.common.CodeFormat;

/** The rule for the code in a game's link. */
public final class ShareCode {

  private ShareCode() {}

  /** A code that cannot exist is the same "not found" as one nobody holds. */
  public static void requirePossible(String shareCode) {
    if (!CodeFormat.isPossible(shareCode)) {
      throw new GameNotFoundException();
    }
  }
}
