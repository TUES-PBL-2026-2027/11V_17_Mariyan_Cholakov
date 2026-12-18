package bg.deuce.user;

import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

  // Checked against when the email is unknown, so a miss takes as long as a wrong password and
  // response time does not reveal which emails have an account.
  private final String decoyHash;

  private final UserRepository users;
  private final PasswordEncoder passwordEncoder;

  public UserService(UserRepository users, PasswordEncoder passwordEncoder) {
    this.users = users;
    this.passwordEncoder = passwordEncoder;
    this.decoyHash = passwordEncoder.encode("decoy");
  }

  @Transactional
  public User register(RegisterRequest request) {
    String email = normalize(request.email());
    if (users.existsByEmail(email)) {
      throw new EmailTakenException();
    }
    var user =
        User.withPassword(
            email, passwordEncoder.encode(request.password()), request.displayName().strip());
    try {
      return users.saveAndFlush(user);
    } catch (DataIntegrityViolationException e) {
      // Two sign-ups with the same email can both pass the check above; the unique index decides.
      throw new EmailTakenException();
    }
  }

  @Transactional(readOnly = true)
  public User authenticate(LoginRequest request) {
    var user = users.findByEmail(normalize(request.email()));
    // Google-only accounts have no password hash, so they cannot sign in this way.
    String hash = user.map(User::getPasswordHash).orElse(decoyHash);
    boolean matches = hash != null && passwordEncoder.matches(request.password(), hash);
    if (user.isEmpty() || !matches) {
      throw new InvalidCredentialsException();
    }
    return user.get();
  }

  private static String normalize(String email) {
    return email.strip().toLowerCase(Locale.ROOT);
  }
}
