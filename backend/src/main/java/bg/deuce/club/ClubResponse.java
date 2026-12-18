package bg.deuce.club;

public record ClubResponse(
    Long id, String name, String address, String clickplayUrl, Long districtId) {

  static ClubResponse from(Club club) {
    // The district was fetched with the club, so reading its id costs no extra query.
    Long districtId = club.getDistrict() == null ? null : club.getDistrict().getId();
    return new ClubResponse(
        club.getId(), club.getName(), club.getAddress(), club.getClickplayUrl(), districtId);
  }
}
