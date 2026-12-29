package bg.deuce.user.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import org.hibernate.annotations.DynamicUpdate;

/** A person with an account. Signs in with a password or with Google. */
// Only changed columns are written. A rename and a Google link can happen at the same moment in
// two transactions; a whole-row write would put back the old display name or, worse, the password
// hash the link just cleared.
@Entity
@DynamicUpdate
@Table(name = "users")
public class User extends BaseEntity {

  // Same limit as the column size.
  public static final int DISPLAY_NAME_MAX_LENGTH = 60;

  // Stored as citext, so the database treats "A@x.bg" and "a@x.bg" as the same address.
  @Column(nullable = false, columnDefinition = "citext")
  private String email;

  @Column(name = "password_hash")
  private String passwordHash;

  @Column(name = "google_subject")
  private String googleSubject;

  @Column(name = "display_name", nullable = false)
  private String displayName;

  // Every token carries this; raising it refuses all that were issued before.
  @Column(name = "token_version", nullable = false)
  private int tokenVersion;

  protected User() {
    // Required by JPA.
  }

  /** The password must already be hashed; this class never sees the raw one. */
  public static User withPassword(String email, String passwordHash, String displayName) {
    var user = new User();
    user.email = email;
    user.passwordHash = passwordHash;
    user.displayName = displayName;
    return user;
  }

  /** An account made by a first Google sign-in: it has no password. */
  public static User withGoogle(String email, String googleSubject, String displayName) {
    var user = new User();
    user.email = email;
    user.googleSubject = googleSubject;
    user.displayName = displayName;
    return user;
  }

  /**
   * Attaches a Google account and removes the password. Sign-up never checks that the address is
   * the person's own, so whoever set the password may not own it; Google has now shown who does.
   * Keeping the password would let someone register a stranger's email in advance and still get in
   * after the real owner links Google. The tokens that password got are refused from now on too. An
   * account without a password keeps its tokens: only Google could have issued them.
   */
  public void linkGoogle(String subject) {
    if (googleSubject != null && !googleSubject.equals(subject)) {
      throw new GoogleAccountMismatchException();
    }
    this.googleSubject = subject;
    if (hasPassword()) {
      this.passwordHash = null;
      this.tokenVersion++;
    }
  }

  /** Surrounding spaces are dropped; the name must already be within the limits. */
  public void rename(String newDisplayName) {
    this.displayName = newDisplayName.strip();
  }

  public TokenHolder tokenHolder() {
    return new TokenHolder(getId(), tokenVersion);
  }

  public String getEmail() {
    return email;
  }

  /** False for an account that only signs in with Google. */
  public boolean hasPassword() {
    return passwordHash != null;
  }

  public String getPasswordHash() {
    return passwordHash;
  }

  public String getGoogleSubject() {
    return googleSubject;
  }

  public String getDisplayName() {
    return displayName;
  }
}
