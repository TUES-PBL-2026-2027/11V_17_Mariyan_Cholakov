package bg.deuce.common;

import java.util.regex.Pattern;

/** What a code in a share or invite link can look like, so a stranger's input is checked first. */
public final class CodeFormat {

  // Same limit as the code columns.
  public static final int MAX_LENGTH = 12;

  // Anything else cannot be a stored code, and some of it (a NUL character) PostgreSQL refuses.
  private static final Pattern POSSIBLE_CODE =
      Pattern.compile("[A-Za-z0-9]{1,%d}".formatted(MAX_LENGTH));

  private CodeFormat() {}

  public static boolean isPossible(String code) {
    return POSSIBLE_CODE.matcher(code).matches();
  }
}
