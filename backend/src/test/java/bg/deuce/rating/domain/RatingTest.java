package bg.deuce.rating.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class RatingTest {

  private static final Instant LATER = Instant.parse("2026-12-20T10:00:00Z");

  @Test
  void isProvisional_oneMatchShort_isTrue() {
    assertThat(ratingWithMatches(Rating.PROVISIONAL_MATCHES - 1).isProvisional()).isTrue();
  }

  @Test
  void isProvisional_enoughRatedMatches_isFalse() {
    assertThat(ratingWithMatches(Rating.PROVISIONAL_MATCHES).isProvisional()).isFalse();
  }

  @Test
  void apply_roundsToTheColumnScales() {
    Rating rating = seeded();

    rating.apply(new Glicko2Rating(1516.345, 290.126, 0.0599996), LATER);

    assertThat(rating.getRating()).isEqualByComparingTo("1516.35");
    assertThat(rating.getRating().scale()).isEqualTo(2);
    assertThat(rating.getDeviation()).isEqualByComparingTo("290.13");
    assertThat(rating.getDeviation().scale()).isEqualTo(2);
    assertThat(rating.getVolatility()).isEqualByComparingTo("0.060000");
    assertThat(rating.getVolatility().scale()).isEqualTo(6);
  }

  @Test
  void apply_countsTheMatchAndStampsTheTime() {
    Rating rating = seeded();

    rating.apply(new Glicko2Rating(1520, 300, 0.06), LATER);

    assertThat(rating.getRatedMatches()).isEqualTo(1);
    assertThat(rating.getUpdatedAt()).isEqualTo(LATER);
  }

  @Test
  void apply_lastProvisionalMatch_endsTheProvisionalPeriod() {
    Rating rating = ratingWithMatches(Rating.PROVISIONAL_MATCHES - 1);
    assertThat(rating.isProvisional()).isTrue();

    rating.apply(new Glicko2Rating(1520, 300, 0.06), LATER);

    assertThat(rating.isProvisional()).isFalse();
  }

  @Test
  void toGlicko2_returnsTheStoredValues() {
    Glicko2Rating values = seeded().toGlicko2();

    assertThat(values).isEqualTo(new Glicko2Rating(1500, 350, 0.06));
  }

  private Rating seeded() {
    return Rating.seed(1L, StartingRating.fromNtrp(new BigDecimal("3.5")), Instant.EPOCH);
  }

  private Rating ratingWithMatches(int ratedMatches) {
    Rating rating = seeded();
    for (int played = 0; played < ratedMatches; played++) {
      rating.apply(rating.toGlicko2(), Instant.EPOCH);
    }
    return rating;
  }
}
