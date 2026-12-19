package bg.deuce.club.web;

import bg.deuce.club.domain.DistrictSummary;
import bg.deuce.club.service.DistrictService;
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
  public List<DistrictSummary> list() {
    return districtService.listAll();
  }
}
