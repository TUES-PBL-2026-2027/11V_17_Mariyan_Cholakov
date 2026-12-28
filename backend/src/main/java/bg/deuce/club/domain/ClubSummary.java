package bg.deuce.club.domain;

public record ClubSummary(
    Long id, String name, String address, String clickplayUrl, String websiteUrl, Long districtId) {
  public static ClubSummary from(Club club) {
    // The district was fetched with the club, so reading its id costs no extra query.
    Long districtId = club.getDistrict() == null ? null : club.getDistrict().getId();
    return new ClubSummary(
        club.getId(),
        club.getName(),
        club.getAddress(),
        club.getClickplayUrl(),
        club.getWebsiteUrl(),
        districtId);
  }
}
