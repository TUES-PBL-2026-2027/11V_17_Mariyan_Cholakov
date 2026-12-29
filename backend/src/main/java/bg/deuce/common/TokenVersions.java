package bg.deuce.common;

import java.util.OptionalInt;

/** The version a user's tokens must carry. Declared here so checking a token needs no feature. */
public interface TokenVersions {

  /** Empty when there is no such user. */
  OptionalInt currentFor(Long userId);
}
