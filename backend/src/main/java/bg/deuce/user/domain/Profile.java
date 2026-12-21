package bg.deuce.user.domain;

import java.math.BigDecimal;

public record Profile(
    BigDecimal ntrp, int birthYear, Long districtId, String districtName, int reliability) {
  public static Profile from(PlayerProfile profile) {
    return new Profile(
        profile.getNtrp(),
        profile.getBirthYear(),
        profile.getDistrict().getId(),
        profile.getDistrict().getName(),
        profile.getReliability());
  }
}
