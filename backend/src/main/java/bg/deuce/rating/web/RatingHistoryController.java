package bg.deuce.rating.web;

import bg.deuce.rating.domain.PlayerRatingHistory;
import bg.deuce.rating.service.RatingHistoryService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
  public PlayerRatingHistory ratingHistory(
      @AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    // A checked token's subject is the id of an existing user. Asking the user feature would tie
    // rating and user into a cycle.
    return service.historyOf(id, Long.valueOf(jwt.getSubject()));
  }
}
