package bg.deuce.common;

import java.util.random.RandomGenerator;

/** Makes the random codes in invite links. The random source is passed in so tests can seed it. */
public class InviteCodeGenerator {

  public static final int CODE_LENGTH = 10;

  // URL-safe and free of look-alikes: no 0, O, 1, l or I, so a code read aloud or typed from a
  // screenshot is not mistaken.
  static final String ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

  private final RandomGenerator random;

  public InviteCodeGenerator(RandomGenerator random) {
    this.random = random;
  }

  public String next() {
    var code = new StringBuilder(CODE_LENGTH);
    for (int i = 0; i < CODE_LENGTH; i++) {
      code.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
    }
    return code.toString();
  }
}
