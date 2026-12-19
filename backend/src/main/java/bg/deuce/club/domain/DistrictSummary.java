package bg.deuce.club.domain;

public record DistrictSummary(Long id, String name) {
  public static DistrictSummary from(District district) {
    return new DistrictSummary(district.getId(), district.getName());
  }
}
