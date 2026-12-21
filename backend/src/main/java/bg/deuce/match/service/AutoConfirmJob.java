package bg.deuce.match.service;

import java.time.Clock;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Wakes up on a timer and confirms the scores nobody answered in time. */
@Component
public class AutoConfirmJob {

  private final AutoConfirmService autoConfirmService;
  private final Clock clock;

  public AutoConfirmJob(AutoConfirmService autoConfirmService, Clock clock) {
    this.autoConfirmService = autoConfirmService;
    this.clock = clock;
  }

  @Scheduled(fixedDelayString = "${deuce.matches.auto-confirm-every:PT5M}")
  public void run() {
    autoConfirmService.confirmDue(clock.instant());
  }
}
