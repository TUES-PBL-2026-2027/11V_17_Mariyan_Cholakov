package bg.deuce.common;

/** Limits that apply to any text a user sends. */
public final class Text {

  // PostgreSQL text cannot hold the NUL character, so it is refused at the door.
  public static final String WITHOUT_NUL = "[^\\x00]*";

  // Characters that show nothing by themselves: every kind of space, control and format characters
  // such as the zero-width space, combining marks, and four letters and symbols drawn as a blank.
  private static final String INVISIBLE =
      "\\p{Z}\\p{Cc}\\p{Cf}\\p{M}\\x{115F}\\x{1160}\\x{2800}\\x{3164}\\x{FFA0}";

  private static final String HAS_VISIBLE = "(?s).*[^" + INVISIBLE + "].*";

  /**
   * For a name that @NotBlank also guards: a text it already refuses passes here, so one empty
   * field is reported once.
   */
  public static final String VISIBLE_UNLESS_BLANK = "\\p{javaWhitespace}*|" + HAS_VISIBLE;

  private Text() {}

  /** False for a text that would look empty on screen. */
  public static boolean hasVisibleCharacter(String text) {
    return text.matches(HAS_VISIBLE);
  }
}
