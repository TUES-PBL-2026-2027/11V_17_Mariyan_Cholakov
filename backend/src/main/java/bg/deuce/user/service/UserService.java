package bg.deuce.user.service;

import bg.deuce.common.Emails;
import bg.deuce.user.domain.Account;
import bg.deuce.user.domain.EmailTakenException;
import bg.deuce.user.domain.InvalidCredentialsException;
import bg.deuce.user.domain.TokenHolder;
import bg.deuce.user.domain.UnknownTokenUserException;
import bg.deuce.user.domain.User;
import bg.deuce.user.repository.UserRepository;
import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

  static final String DECOY_PASSWORD = "decoy";

  // Checked against when the email is unknown, so a miss takes as long as a wrong password and
  // response time does not reveal which emails have an account.
  private final String decoyHash;

  private final UserRepository users;
  private final PasswordEncoder passwordEncoder;
  private final LoginAttempts loginAttempts;

  public UserService(
      UserRepository users, PasswordEncoder passwordEncoder, LoginAttempts loginAttempts) {
    this.users = users;
    this.passwordEncoder = passwordEncoder;
    this.loginAttempts = loginAttempts;
    this.decoyHash = passwordEncoder.encode(DECOY_PASSWORD);
  }

  @Transactional
  public Account register(String rawEmail, String password, String displayName) {
    String email = Emails.normalize(rawEmail);
    if (users.existsByEmail(email)) {
      throw new EmailTakenException();
    }
    User user = User.withPassword(email, passwordEncoder.encode(password), displayName.strip());
    try {
      return Account.from(users.saveAndFlush(user));
    } catch (DataIntegrityViolationException e) {
      // Two sign-ups with the same email can both pass the check above; the unique index decides.
      throw new EmailTakenException();
    }
  }

  /**
   * Throws {@link bg.deuce.user.domain.TooManyLoginAttemptsException} without looking at the
   * password once an email has failed too often, whether or not it has an account.
   */
  @Transactional(readOnly = true)
  public TokenHolder authenticate(String rawEmail, String password) {
    String email = Emails.normalize(rawEmail);
    loginAttempts.start(email);
    // A Google-only account has no password, so here it is treated like an unknown email.
    Optional<User> user = users.findByEmail(email).filter(User::hasPassword);
    String hash = user.map(User::getPasswordHash).orElse(decoyHash);
    boolean matches = passwordEncoder.matches(password, hash);
    if (user.isEmpty() || !matches) {
      throw new InvalidCredentialsException();
    }
    loginAttempts.clear(email);
    return user.get().tokenHolder();
  }

  /**
   * Finds the user a token was issued to. A token can outlive its account, and a validly signed
   * token with a non-numeric subject is just as useless, so both mean "not signed in".
   */
  @Transactional(readOnly = true)
  public Account getByTokenSubject(String subject) {
    try {
      return users
          .findById(Long.valueOf(subject))
          .map(Account::from)
          .orElseThrow(UnknownTokenUserException::new);
    } catch (NumberFormatException e) {
      throw new UnknownTokenUserException();
    }
  }

  @Transactional
  public Account rename(Long userId, String displayName) {
    User user = users.findById(userId).orElseThrow(UnknownTokenUserException::new);
    user.rename(displayName);
    return Account.from(user);
  }

  /** Display names by user id, in one query. Ids without a user are left out. */
  @Transactional(readOnly = true)
  public Map<Long, String> displayNames(Collection<Long> userIds) {
    return users.findAllById(userIds).stream()
        .collect(Collectors.toMap(User::getId, User::getDisplayName));
  }
}
