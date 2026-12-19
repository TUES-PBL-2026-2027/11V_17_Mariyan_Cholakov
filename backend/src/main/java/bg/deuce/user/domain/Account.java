package bg.deuce.user.domain;

/** A user as the rest of the application may see one: no password hash. */
public record Account(Long id, String email, String displayName) {
  public static Account from(User user) {
    return new Account(user.getId(), user.getEmail(), user.getDisplayName());
  }
}
