package bg.deuce.user.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class UserTest {

  @Test
  void withGoogle_hasNoPassword() {
    User user = User.withGoogle("ivan@example.com", "sub-1", "Ivan");

    assertThat(user.getPasswordHash()).isNull();
    assertThat(user.getGoogleSubject()).isEqualTo("sub-1");
    assertThat(user.getEmail()).isEqualTo("ivan@example.com");
    assertThat(user.getDisplayName()).isEqualTo("Ivan");
  }

  @Test
  void linkGoogle_setsTheSubjectAndRemovesThePassword() {
    User user = User.withPassword("ivan@example.com", "hash", "Ivan");

    user.linkGoogle("sub-1");

    assertThat(user.getGoogleSubject()).isEqualTo("sub-1");
    assertThat(user.getPasswordHash()).isNull();
  }

  @Test
  void linkGoogle_sameSubjectAgain_changesNothing() {
    User user = User.withGoogle("ivan@example.com", "sub-1", "Ivan");

    user.linkGoogle("sub-1");

    assertThat(user.getGoogleSubject()).isEqualTo("sub-1");
  }

  @Test
  void linkGoogle_accountWithPassword_raisesTheTokenVersionOnce() {
    User user = User.withPassword("ivan@example.com", "hash", "Ivan");

    user.linkGoogle("sub-1");
    user.linkGoogle("sub-1");

    assertThat(user.tokenHolder().tokenVersion()).isEqualTo(1);
  }

  @Test
  void linkGoogle_otherSubject_throwsAndKeepsTheFirst() {
    User user = User.withGoogle("ivan@example.com", "sub-1", "Ivan");

    assertThatThrownBy(() -> user.linkGoogle("sub-2"))
        .isInstanceOf(GoogleAccountMismatchException.class);
    assertThat(user.getGoogleSubject()).isEqualTo("sub-1");
  }
}
