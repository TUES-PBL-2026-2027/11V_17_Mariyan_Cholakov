package bg.deuce.user.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import bg.deuce.club.domain.District;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class PlayerProfileTest {

  @Test
  void create_startsAtTheTopScore() {
    assertThat(profile().getReliability()).isEqualTo(PlayerProfile.MAX_RELIABILITY);
  }

  @ParameterizedTest
  @CsvSource({
    "100, -10, 90",
    "100, 2, 100",
    "99, 2, 100",
    "95, 2, 97",
    "5, -10, 0",
    "0, -20, 0",
    "0, 2, 2",
    "1, -2147483648, 0",
    "99, 2147483647, 100"
  })
  void adjustReliability_clampsTheResultBetweenZeroAndOneHundred(
      int start, int change, int expected) {
    PlayerProfile profile = profile();
    profile.adjustReliability(start - PlayerProfile.MAX_RELIABILITY);

    profile.adjustReliability(change);

    assertThat(profile.getReliability()).isEqualTo(expected);
  }

  private static PlayerProfile profile() {
    var data = new ProfileData(new BigDecimal("3.5"), 1990, 1L);
    return PlayerProfile.create(1L, data, mock(District.class));
  }
}
