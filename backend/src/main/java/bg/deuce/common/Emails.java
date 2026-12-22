package bg.deuce.common;

import java.util.Locale;

/** How an email address is stored: without surrounding spaces and in lower case. */
public final class Emails {

  private Emails() {}

  public static String normalize(String email) {
    return email.strip().toLowerCase(Locale.ROOT);
  }
}
