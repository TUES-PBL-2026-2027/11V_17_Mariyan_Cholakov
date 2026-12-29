package bg.deuce.user.service;

import bg.deuce.user.domain.TooManyLoginAttemptsException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.LinkedHashMap;
import org.springframework.stereotype.Component;

/**
 * Limits how often the password of one email can be guessed. Not by IP address: every request
 * arrives through the frontend's proxy. The counts are kept in memory, which is enough while one
 * backend instance runs; more instances would each allow their own guesses.
 */
@Component
public class LoginAttempts {

  static final int MAX_FAILURES = 10;
  static final Duration FAILURE_WINDOW = Duration.ofMinutes(15);

  // Anyone can try made-up emails, so the one tried longest ago is forgotten beyond this many.
  static final int MAX_TRACKED_EMAILS = 10_000;

  private final Clock clock;

  // In the order the emails were last tried.
  private final LinkedHashMap<String, Deque<Instant>> failures =
      new LinkedHashMap<>(16, 0.75f, true);

  public LoginAttempts(Clock clock) {
    this.clock = clock;
  }

  /**
   * Called before the password is checked, and counts the attempt as failed until {@link #clear}
   * says otherwise: counted afterwards, any number of requests sent at once would all be checked. A
   * refused attempt is not counted, so trying again does not lengthen the wait.
   */
  synchronized void start(String email) {
    Instant now = clock.instant();
    Deque<Instant> recent = failures.computeIfAbsent(email, unused -> new ArrayDeque<>());
    Instant windowStart = now.minus(FAILURE_WINDOW);
    while (!recent.isEmpty() && !recent.getFirst().isAfter(windowStart)) {
      recent.removeFirst();
    }
    if (recent.size() >= MAX_FAILURES) {
      throw new TooManyLoginAttemptsException();
    }
    recent.addLast(now);
    if (failures.size() > MAX_TRACKED_EMAILS) {
      failures.pollFirstEntry();
    }
  }

  synchronized void clear(String email) {
    failures.remove(email);
  }
}
