package bg.deuce.user.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.user.domain.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
class UserRepositoryTest {

  private static final String EMAIL = "Ivan@Example.com";

  @Autowired private UserRepository users;

  @Autowired private JdbcTemplate jdbc;

  @BeforeEach
  void cleanUsers() {
    users.deleteAll();
  }

  @Test
  void save_newUser_assignsIdAndCreatedAt() {
    User saved = users.saveAndFlush(User.withPassword(EMAIL, "hash", "Ivan"));

    assertThat(saved.getId()).isNotNull();
    assertThat(saved.getCreatedAt()).isNotNull();
  }

  @Test
  void findByEmail_differentLetterCase_findsTheUser() {
    users.saveAndFlush(User.withPassword(EMAIL, "hash", "Ivan"));

    assertThat(users.findByEmail("ivan@example.com")).isPresent();
    assertThat(users.existsByEmail("IVAN@EXAMPLE.COM")).isTrue();
  }

  @Test
  void findByEmail_unknownEmail_returnsEmpty() {
    assertThat(users.findByEmail("nobody@example.com")).isEmpty();
  }

  @Test
  void save_sameEmailInOtherCase_isRejected() {
    users.saveAndFlush(User.withPassword(EMAIL, "hash", "Ivan"));

    assertThatThrownBy(
            () -> users.saveAndFlush(User.withPassword("ivan@example.com", "hash", "Other")))
        .isInstanceOf(DataIntegrityViolationException.class);
  }

  @Test
  void insert_withoutPasswordOrGoogleId_isRejectedByDatabase() {
    assertThatThrownBy(() ->
            jdbc.update("INSERT INTO users (email, display_name) VALUES ('a@example.com', 'A')"))
        .isInstanceOf(DataIntegrityViolationException.class);
  }
}
