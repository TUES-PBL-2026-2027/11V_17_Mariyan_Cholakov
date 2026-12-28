package bg.deuce.match.domain;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import org.junit.jupiter.api.Test;

class DisputeReportTest {

  private static final Score SCORE = Score.of(List.of(MatchSet.of(6, 4), MatchSet.of(6, 2)));

  @Test
  void report_aWrongScoreWithoutAProposal_throws() {
    assertThatThrownBy(() -> new DisputeReport(DisputeReason.WRONG_SCORE, null, null))
        .isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void report_aMatchNotPlayedWithAProposal_throws() {
    assertThatThrownBy(() -> new DisputeReport(DisputeReason.DIDNT_PLAY, null, SCORE))
        .isInstanceOf(InvalidMatchException.class);
  }

  @Test
  void report_theReasonNobodyCanActOn_throws() {
    assertThatThrownBy(() -> new DisputeReport(DisputeReason.OTHER, "?", null))
        .isInstanceOf(InvalidMatchException.class);
  }
}
