package bg.deuce.ranking.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import bg.deuce.ranking.domain.InvalidRankingKeyException;
import bg.deuce.ranking.domain.RankingFilter;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class AgeGroupScopeTest {

  private static final Long USER_ID = 7L;
  private static final String MAX_BIRTH_YEAR = "maxBirthYear";

  @Test
  void filterFor_subtractsTheAgeFromTheCurrentYear() {
    AgeGroupScope scope = scopeAt("2026-06-15T12:00:00Z");

    RankingFilter filter = scope.filterFor(USER_ID, "45");

    assertThat(filter.parameters()).containsEntry(MAX_BIRTH_YEAR, 1981);
  }

  @Test
  void filterFor_aroundNewYear_countsTheYearInSofiaNotUtc() {
    // 22:30 UTC on 31 December is already 1 January, 00:30, in Sofia.
    AgeGroupScope scope = scopeAt("2026-12-31T22:30:00Z");

    RankingFilter filter = scope.filterFor(USER_ID, "35");

    assertThat(filter.parameters()).containsEntry(MAX_BIRTH_YEAR, 1992);
  }

  @Test
  void filterFor_withAnAgeThatIsNotOffered_throws() {
    AgeGroupScope scope = scopeAt("2026-06-15T12:00:00Z");

    assertThatThrownBy(() -> scope.filterFor(USER_ID, "40"))
        .isInstanceOf(InvalidRankingKeyException.class);
  }

  @Test
  void filterFor_withoutAKey_throws() {
    AgeGroupScope scope = scopeAt("2026-06-15T12:00:00Z");

    assertThatThrownBy(() -> scope.filterFor(USER_ID, null))
        .isInstanceOf(InvalidRankingKeyException.class);
  }

  private static AgeGroupScope scopeAt(String instant) {
    return new AgeGroupScope(Clock.fixed(Instant.parse(instant), ZoneOffset.UTC));
  }
}
