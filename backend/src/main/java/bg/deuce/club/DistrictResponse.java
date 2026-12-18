package bg.deuce.club;

public record DistrictResponse(Long id, String name) {

  static DistrictResponse from(District district) {
    return new DistrictResponse(district.getId(), district.getName());
  }
}
