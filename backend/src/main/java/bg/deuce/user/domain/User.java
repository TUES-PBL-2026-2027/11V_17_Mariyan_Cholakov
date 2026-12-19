package bg.deuce.user.domain;

import bg.deuce.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** A person with an account. Signs in with a password, with Google, or both. */
@Entity
@Table(name = "users")
public class User extends BaseEntity {

  // Stored as citext, so the database treats "A@x.bg" and "a@x.bg" as the same address.
  @Column(nullable = false, columnDefinition = "citext")
  private String email;

  @Column(name = "password_hash")
  private String passwordHash;

  @Column(name = "google_subject")
  private String googleSubject;

  @Column(name = "display_name", nullable = false)
  private String displayName;

  protected User() {
    // Required by JPA.
  }

  private User(String email, String passwordHash, String googleSubject, String displayName) {
    this.email = email;
    this.passwordHash = passwordHash;
    this.googleSubject = googleSubject;
    this.displayName = displayName;
  }

  /** The password must already be hashed; this class never sees the raw one. */
  public static User withPassword(String email, String passwordHash, String displayName) {
    return new User(email, passwordHash, null, displayName);
  }

  public String getEmail() {
    return email;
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
