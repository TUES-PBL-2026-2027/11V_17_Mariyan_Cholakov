package bg.deuce.rating.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class StartingRatingTest {

  @ParameterizedTest
  @CsvSource({"2.5,1200", "3.0,1350", "3.5,1500", "4.0,1650", "4.5,1800", "5.0,1950"})
  void fromNtrp_validLevel_mapsToLinearRating(String ntrp, String expectedRating) {
    var start = StartingRating.fromNtrp(new BigDecimal(ntrp));

    assertThat(start.rating()).isEqualByComparingTo(expectedRating);
    assertThat(start.deviation()).isEqualByComparingTo("350");
    assertThat(start.volatility()).isEqualByComparingTo("0.06");
  }

  @Test
  void fromNtrp_extraTrailingZero_isAccepted() {
    assertThat(StartingRating.fromNtrp(new BigDecimal("3.50")).rating())
        .isEqualByComparingTo("1500");
  }

  @ParameterizedTest
  @ValueSource(strings = {"5.5", "2.0", "2.4", "3.3", "3.25", "0", "-3.5", "5.01", "100"})
  void fromNtrp_invalidLevel_throwsInvalidNtrp(String ntrp) {
    assertThatThrownBy(() -> StartingRating.fromNtrp(new BigDecimal(ntrp)))
        .isInstanceOf(InvalidNtrpException.class);
  }

  @Test
  void fromNtrp_null_throwsInvalidNtrp() {
    assertThatThrownBy(() -> StartingRating.fromNtrp(null))
        .isInstanceOf(InvalidNtrpException.class);
  }

  @Test
  void validate_extraTrailingZero_returnsScaleOne() {
    assertThat(Ntrp.validate(new BigDecimal("4.00")).toPlainString()).isEqualTo("4.0");
  }
}
