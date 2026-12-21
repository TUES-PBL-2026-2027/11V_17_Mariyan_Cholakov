package bg.deuce.rating.web;

import bg.deuce.rating.domain.PlayerRatingHistory;
import bg.deuce.rating.service.RatingHistoryService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/players")
public class RatingHistoryController {

  private final RatingHistoryService service;

  public RatingHistoryController(RatingHistoryService service) {
    this.service = service;
  }

  @GetMapping("/{id}/rating-history")
  public PlayerRatingHistory ratingHistory(@PathVariable Long id) {
    return service.historyOf(id);
  }
}
