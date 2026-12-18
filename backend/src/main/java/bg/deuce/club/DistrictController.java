package bg.deuce.club;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The list of districts for the profile form. */
@RestController
@RequestMapping("/api/districts")
public class DistrictController {

  private final DistrictService districtService;

  public DistrictController(DistrictService districtService) {
    this.districtService = districtService;
  }

  @GetMapping
  public List<DistrictResponse> list() {
    return districtService.listAll().stream().map(DistrictResponse::from).toList();
  }
}
