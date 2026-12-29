package bg.deuce.user.service;

import bg.deuce.common.Emails;
import bg.deuce.user.domain.ConcurrentSignInException;
import bg.deuce.user.domain.GoogleIdentity;
import bg.deuce.user.domain.TokenHolder;
import bg.deuce.user.domain.UnverifiedGoogleEmailException;
import bg.deuce.user.domain.User;
import bg.deuce.user.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Finds the account a Google identity belongs to, linking or creating it when needed. */
@Service
public class GoogleAccounts {

  private final UserRepository users;

  public GoogleAccounts(UserRepository users) {
    this.users = users;
  }

  @Transactional
  public TokenHolder resolve(GoogleIdentity identity) {
    // The subject never changes, but the email can; so the subject is tried first.
    return users
        .findByGoogleSubject(identity.subject())
        .map(User::tokenHolder)
        .orElseGet(() -> linkOrCreate(identity));
  }

  private TokenHolder linkOrCreate(GoogleIdentity identity) {
    if (!identity.emailVerified()) {
      throw new UnverifiedGoogleEmailException();
    }
    String email = Emails.normalize(identity.email());
    User user =
        users
            .findByEmail(email)
            .map(existing -> link(existing, identity.subject()))
            .orElseGet(() -> User.withGoogle(email, identity.subject(), identity.displayName()));
    return save(user).tokenHolder();
  }

  private static User link(User existing, String subject) {
    existing.linkGoogle(subject);
    return existing;
  }

  private User save(User user) {
    try {
      // Flushed now so a clash with a parallel first sign-in surfaces here and not at commit.
      return users.saveAndFlush(user);
    } catch (DataIntegrityViolationException e) {
      // Both requests found no account; the unique indexes on email and subject let one through.
      throw new ConcurrentSignInException();
    }
  }
}
