package bg.deuce.common;

/** Limits that apply to any text a user sends. */
public final class Text {

  // PostgreSQL text cannot hold the NUL character, so it is refused at the door.
  public static final String WITHOUT_NUL = "[^\\x00]*";

  private Text() {}
}
