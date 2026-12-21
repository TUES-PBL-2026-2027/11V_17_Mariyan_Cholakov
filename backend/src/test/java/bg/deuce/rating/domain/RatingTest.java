package bg.deuce.rating.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class RatingTest {

  @Test
  void isProvisional_fourRatedMatches_isTrue() {
    assertThat(ratingWithMatches(4).isProvisional()).isTrue();
  }

  @Test
  void isProvisional_fiveRatedMatches_isFalse() {
    assertThat(ratingWithMatches(Rating.PROVISIONAL_MATCHES).isProvisional()).isFalse();
  }

  private Rating ratingWithMatches(int ratedMatches) {
    Rating rating = Rating.seed(1L, StartingRating.fromNtrp(new BigDecimal("3.5")), Instant.EPOCH);
    ReflectionTestUtils.setField(rating, "ratedMatches", ratedMatches);
    return rating;
  }
}
