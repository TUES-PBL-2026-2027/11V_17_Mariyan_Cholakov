package bg.deuce.user.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import bg.deuce.user.domain.ConcurrentSignInException;
import bg.deuce.user.domain.GoogleIdentity;
import bg.deuce.user.domain.UnverifiedGoogleEmailException;
import bg.deuce.user.domain.User;
import bg.deuce.user.repository.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;

class GoogleAccountsTest {

  private final UserRepository users = mock(UserRepository.class);
  private GoogleAccounts accounts;

  @BeforeEach
  void setUp() {
    accounts = new GoogleAccounts(users);
    when(users.findByGoogleSubject(any())).thenReturn(Optional.empty());
    when(users.findByEmail(any())).thenReturn(Optional.empty());
  }

  @Test
  void resolve_twoFirstSignInsAtOnce_theLoserGetsAConflict() {
    when(users.saveAndFlush(any(User.class)))
        .thenThrow(new DataIntegrityViolationException("duplicate key"));

    assertThatThrownBy(() -> accounts.resolve(identity(true)))
        .isInstanceOf(ConcurrentSignInException.class);
  }

  @Test
  void resolve_unverifiedEmailOfUnknownSubject_throwsWithoutLookingForAnAccount() {
    assertThatThrownBy(() -> accounts.resolve(identity(false)))
        .isInstanceOf(UnverifiedGoogleEmailException.class);

    verify(users, never()).findByEmail(any());
    verify(users, never()).saveAndFlush(any(User.class));
  }

  @Test
  void resolve_newEmail_savesAGoogleOnlyUserWithNormalizedEmail() {
    when(users.saveAndFlush(any(User.class))).thenAnswer(call -> call.getArgument(0));

    accounts.resolve(new GoogleIdentity("sub-1", " Ivan@Example.COM ", true, "Ivan"));

    ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
    verify(users).saveAndFlush(saved.capture());
    assertThat(saved.getValue().getEmail()).isEqualTo("ivan@example.com");
    assertThat(saved.getValue().getDisplayName()).isEqualTo("Ivan");
  }

  private static GoogleIdentity identity(boolean verified) {
    return new GoogleIdentity("sub-1", "ivan@example.com", verified, "Ivan");
  }
}
