package bg.deuce.user;

import java.math.BigDecimal;

public record ProfileResponse(
    BigDecimal ntrp, int birthYear, Long districtId, String districtName) {

  static ProfileResponse from(PlayerProfile profile) {
    return new ProfileResponse(
        profile.getNtrp(),
        profile.getBirthYear(),
        profile.getDistrict().getId(),
        profile.getDistrict().getName());
  }
}
