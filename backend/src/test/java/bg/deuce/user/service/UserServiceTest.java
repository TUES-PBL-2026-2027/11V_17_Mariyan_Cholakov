package bg.deuce.user.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import bg.deuce.user.domain.Account;
import bg.deuce.user.domain.EmailTakenException;
import bg.deuce.user.domain.InvalidCredentialsException;
import bg.deuce.user.domain.TooManyLoginAttemptsException;
import bg.deuce.user.domain.UnknownTokenUserException;
import bg.deuce.user.domain.User;
import bg.deuce.user.repository.UserRepository;
import java.time.Clock;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class UserServiceTest {

  private static final String PASSWORD = "correct horse";

  // Lowest cost BCrypt allows: the tests check behaviour, not hashing strength.
  private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
  private final UserRepository users = mock(UserRepository.class);
  private UserService service;

  @BeforeEach
  void setUp() {
    service = new UserService(users, encoder, new LoginAttempts(Clock.systemUTC()));
    when(users.saveAndFlush(any(User.class))).thenAnswer(call -> call.getArgument(0));
  }

  @Test
  void register_newEmail_storesHashedPasswordAndLowercaseEmail() {
    service.register("  Ivan@Example.COM ", PASSWORD, " Ivan ");

    ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
    verify(users).saveAndFlush(captor.capture());
    User saved = captor.getValue();
    assertThat(saved.getEmail()).isEqualTo("ivan@example.com");
    assertThat(saved.getDisplayName()).isEqualTo("Ivan");
    assertThat(saved.getPasswordHash()).isNotEqualTo(PASSWORD);
    assertThat(encoder.matches(PASSWORD, saved.getPasswordHash())).isTrue();
  }

  @Test
  void register_emailAlreadyUsed_throwsAndSavesNothing() {
    when(users.existsByEmail("ivan@example.com")).thenReturn(true);

    assertThatThrownBy(() -> service.register("Ivan@example.com", PASSWORD, "Ivan"))
        .isInstanceOf(EmailTakenException.class);
    verify(users, never()).saveAndFlush(any());
  }

  @Test
  void register_uniqueIndexRejectsRacingSignUp_throwsEmailTaken() {
    when(users.saveAndFlush(any(User.class))).thenThrow(new DataIntegrityViolationException("dup"));

    assertThatThrownBy(() -> service.register("ivan@example.com", PASSWORD, "Ivan"))
        .isInstanceOf(EmailTakenException.class);
  }

  @Test
  void authenticate_correctPassword_returnsUser() {
    var user = User.withPassword("ivan@example.com", encoder.encode(PASSWORD), "Ivan");
    when(users.findByEmail("ivan@example.com")).thenReturn(Optional.of(user));

    assertThat(service.authenticate("Ivan@Example.com", PASSWORD)).isEqualTo(user.tokenHolder());
  }

  @Test
  void authenticate_wrongPassword_throwsInvalidCredentials() {
    var user = User.withPassword("ivan@example.com", encoder.encode(PASSWORD), "Ivan");
    when(users.findByEmail("ivan@example.com")).thenReturn(Optional.of(user));

    assertThatThrownBy(() -> service.authenticate("ivan@example.com", "nope"))
        .isInstanceOf(InvalidCredentialsException.class);
  }

  @Test
  void authenticate_unknownEmail_throwsInvalidCredentials() {
    when(users.findByEmail(any())).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.authenticate("who@example.com", PASSWORD))
        .isInstanceOf(InvalidCredentialsException.class);
  }

  @Test
  void authenticate_accountWithoutPassword_throwsInvalidCredentials() {
    var googleOnly = User.withGoogle("g@example.com", "subject", "Google Only");
    when(users.findByEmail("g@example.com")).thenReturn(Optional.of(googleOnly));

    assertThatThrownBy(() -> service.authenticate("g@example.com", PASSWORD))
        .isInstanceOf(InvalidCredentialsException.class);
    // The password behind the decoy hash must not open an account that has none of its own.
    assertThatThrownBy(() -> service.authenticate("g@example.com", UserService.DECOY_PASSWORD))
        .isInstanceOf(InvalidCredentialsException.class);
  }

  @Test
  void authenticate_afterTooManyFailures_doesNotLookAtThePassword() {
    when(users.findByEmail(any())).thenReturn(Optional.empty());
    for (int attempt = 0; attempt < LoginAttempts.MAX_FAILURES; attempt++) {
      assertThatThrownBy(() -> service.authenticate("ivan@example.com", PASSWORD))
          .isInstanceOf(InvalidCredentialsException.class);
    }

    assertThatThrownBy(() -> service.authenticate("ivan@example.com", PASSWORD))
        .isInstanceOf(TooManyLoginAttemptsException.class);
    verify(users, times(LoginAttempts.MAX_FAILURES)).findByEmail("ivan@example.com");
  }

  @Test
  void authenticate_success_forgetsTheEarlierFailures() {
    var user = User.withPassword("ivan@example.com", encoder.encode(PASSWORD), "Ivan");
    when(users.findByEmail("ivan@example.com")).thenReturn(Optional.of(user));
    failToSignIn(LoginAttempts.MAX_FAILURES - 1);

    service.authenticate("ivan@example.com", PASSWORD);

    failToSignIn(LoginAttempts.MAX_FAILURES);
  }

  private void failToSignIn(int times) {
    for (int attempt = 0; attempt < times; attempt++) {
      assertThatThrownBy(() -> service.authenticate("ivan@example.com", "nope"))
          .isInstanceOf(InvalidCredentialsException.class);
    }
  }

  @Test
  void getByTokenSubject_existingUser_returnsUser() {
    var user = User.withPassword("ivan@example.com", "hash", "Ivan");
    when(users.findById(7L)).thenReturn(Optional.of(user));

    assertThat(service.getByTokenSubject("7")).isEqualTo(Account.from(user));
  }

  @Test
  void getByTokenSubject_deletedUser_throwsUnknownTokenUser() {
    when(users.findById(7L)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.getByTokenSubject("7"))
        .isInstanceOf(UnknownTokenUserException.class);
  }

  @Test
  void getByTokenSubject_nonNumericSubject_throwsUnknownTokenUser() {
    assertThatThrownBy(() -> service.getByTokenSubject("not-a-number"))
        .isInstanceOf(UnknownTokenUserException.class);
    verify(users, never()).findById(any());
  }
}
