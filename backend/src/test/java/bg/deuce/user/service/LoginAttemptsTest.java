package bg.deuce.user.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import bg.deuce.user.domain.TooManyLoginAttemptsException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class LoginAttemptsTest {

  private static final Instant NOW = Instant.parse("2026-12-29T10:00:00Z");
  private static final String EMAIL = "ivan@example.com";

  private final Clock clock = mock(Clock.class);
  private final LoginAttempts attempts = new LoginAttempts(clock);

  @BeforeEach
  void startNow() {
    at(Duration.ZERO);
  }

  @Test
  void start_afterTheLimit_throws() {
    fail(EMAIL, LoginAttempts.MAX_FAILURES);

    assertThatThrownBy(() -> attempts.start(EMAIL))
        .isInstanceOf(TooManyLoginAttemptsException.class);
    assertThatCode(() -> attempts.start("other@example.com")).doesNotThrowAnyException();
  }

  @Test
  void start_onceTheWindowHasPassed_isAllowedAgain() {
    fail(EMAIL, LoginAttempts.MAX_FAILURES);

    // Refused attempts on the way must not move the end of the wait.
    at(LoginAttempts.FAILURE_WINDOW.minusSeconds(1));
    assertThatThrownBy(() -> attempts.start(EMAIL))
        .isInstanceOf(TooManyLoginAttemptsException.class);
    at(LoginAttempts.FAILURE_WINDOW);

    assertThatCode(() -> attempts.start(EMAIL)).doesNotThrowAnyException();
  }

  @Test
  void clear_afterASuccess_forgetsTheFailures() {
    fail(EMAIL, LoginAttempts.MAX_FAILURES - 1);

    attempts.clear(EMAIL);

    assertThatCode(() -> fail(EMAIL, LoginAttempts.MAX_FAILURES)).doesNotThrowAnyException();
  }

  @Test
  void start_manyAtOnce_allowsNoMoreThanTheLimit() {
    var allowed = new AtomicInteger();

    try (var threads = Executors.newVirtualThreadPerTaskExecutor()) {
      IntStream.range(0, 200)
          .forEach(request ->
              threads.submit(() -> {
                attempts.start(EMAIL);
                allowed.incrementAndGet();
              }));
    }

    assertThat(allowed).hasValue(LoginAttempts.MAX_FAILURES);
  }

  @Test
  void start_moreEmailsThanAreKept_forgetsTheOneTriedLongestAgo() {
    fail(EMAIL, LoginAttempts.MAX_FAILURES);

    IntStream.range(0, LoginAttempts.MAX_TRACKED_EMAILS)
        .forEach(number -> attempts.start(number + "@example.com"));

    assertThatCode(() -> attempts.start(EMAIL)).doesNotThrowAnyException();
  }

  private void fail(String email, int times) {
    IntStream.range(0, times).forEach(attempt -> attempts.start(email));
  }

  private void at(Duration sinceStart) {
    when(clock.instant()).thenReturn(NOW.plus(sinceStart));
  }
}
