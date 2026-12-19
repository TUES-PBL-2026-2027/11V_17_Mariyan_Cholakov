package bg.deuce.club.web;

import bg.deuce.club.domain.ClubSummary;
import bg.deuce.club.service.ClubService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The list of clubs, optionally narrowed to one district. */
@RestController
@RequestMapping("/api/clubs")
public class ClubController {

  private final ClubService clubService;

  public ClubController(ClubService clubService) {
    this.clubService = clubService;
  }

  @GetMapping
  public List<ClubSummary> list(@RequestParam(required = false) Long districtId) {
    return clubService.list(districtId);
  }
}
