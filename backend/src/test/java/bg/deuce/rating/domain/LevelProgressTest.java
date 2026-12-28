package bg.deuce.rating.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class LevelProgressTest {

  @ParameterizedTest
  @CsvSource({
    "1500,3.5,4.0,0",
    "1642,3.5,4.0,94",
    "1649.99,3.5,4.0,99",
    "1650,4.0,4.5,0",
    "1755,4.0,4.5,70",
    "1949.99,4.5,5.0,99"
  })
  void ofRating_betweenTwoLevels_roundsThePercentDown(
      BigDecimal rating, BigDecimal level, BigDecimal nextLevel, int percent) {
    assertThat(LevelProgress.ofRating(rating))
        .isEqualTo(new LevelProgress(level, nextLevel, percent));
  }

  @ParameterizedTest
  @CsvSource({"1200", "1199.99", "900"})
  void ofRating_atOrBelowTheLowestLevel_startsFromIt(BigDecimal rating) {
    assertThat(LevelProgress.ofRating(rating))
        .isEqualTo(new LevelProgress(new BigDecimal("2.5"), new BigDecimal("3.0"), 0));
  }

  @ParameterizedTest
  @CsvSource({"1950", "2300"})
  void ofRating_atOrAboveTheHighestLevel_isCompleteWithNoNextLevel(BigDecimal rating) {
    assertThat(LevelProgress.ofRating(rating))
        .isEqualTo(new LevelProgress(new BigDecimal("5.0"), null, 100));
  }
}
