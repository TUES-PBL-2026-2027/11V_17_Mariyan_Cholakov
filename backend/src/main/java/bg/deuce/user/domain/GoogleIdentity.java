package bg.deuce.user.domain;

import bg.deuce.common.Text;

/** Who Google says the holder of an ID token is. Only what sign-in needs. */
public record GoogleIdentity(String subject, String email, boolean emailVerified, String name) {

  // Shown only when neither the Google name nor the email gives anything usable.
  static final String FALLBACK_DISPLAY_NAME = "Player";

  /**
   * The Google name, or the part of the email before the @ when there is none. Cut to the length
   * the column allows, so a long name never makes sign-in fail.
   */
  public String displayName() {
    String fromName = clean(name);
    if (!fromName.isEmpty()) {
      return fromName;
    }
    String fromEmail = clean(localPart());
    return fromEmail.isEmpty() ? FALLBACK_DISPLAY_NAME : fromEmail;
  }

  private String localPart() {
    if (email == null) {
      return null;
    }
    int at = email.indexOf('@');
    return at < 0 ? email : email.substring(0, at);
  }

  private static String clean(String raw) {
    if (raw == null) {
      return "";
    }
    // NUL cannot be stored in PostgreSQL text.
    String text = raw.replace("\0", "").strip();
    String name = cut(text, User.DISPLAY_NAME_MAX_LENGTH).strip();
    return Text.hasVisibleCharacter(name) ? name : "";
  }

  private static String cut(String text, int maxLength) {
    if (text.length() <= maxLength) {
      return text;
    }
    // Cutting between the two halves of a surrogate pair would leave a broken character.
    boolean splitsPair = Character.isHighSurrogate(text.charAt(maxLength - 1));
    return text.substring(0, splitsPair ? maxLength - 1 : maxLength);
  }
}
