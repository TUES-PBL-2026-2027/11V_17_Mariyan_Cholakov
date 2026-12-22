package bg.deuce.game.web;

import bg.deuce.game.domain.FeedPage;
import bg.deuce.game.domain.GameDetails;
import bg.deuce.game.service.FeedService;
import bg.deuce.game.service.GameService;
import bg.deuce.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/games")
public class GameController {

  private final UserService userService;
  private final GameService gameService;

  private final FeedService feedService;

  public GameController(UserService userService, GameService gameService, FeedService feedService) {
    this.userService = userService;
    this.gameService = gameService;
    this.feedService = feedService;
  }

  @GetMapping
  public FeedPage feed(@AuthenticationPrincipal Jwt jwt, @Valid FeedRequest request) {
    return feedService.list(userId(jwt), request.toFilter());
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public GameDetails create(
      @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CreateGameRequest request) {
    return gameService.create(userId(jwt), request.toNewGame());
  }

  @GetMapping("/{id}")
  public GameDetails get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return gameService.get(userId(jwt), id);
  }

  @GetMapping("/by-code/{shareCode}")
  public GameDetails getByShareCode(
      @AuthenticationPrincipal Jwt jwt, @PathVariable String shareCode) {
    return gameService.getByShareCode(userId(jwt), shareCode);
  }

  @PostMapping("/{id}/join")
  public GameDetails join(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return gameService.join(userId(jwt), id);
  }

  @DeleteMapping("/{id}/join")
  public GameDetails leave(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return gameService.leave(userId(jwt), id);
  }

  @PostMapping("/{id}/cancel")
  public GameDetails cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return gameService.cancel(userId(jwt), id);
  }

  @PutMapping("/{id}/court-booking")
  public GameDetails setCourtBooked(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long id,
      @Valid @RequestBody CourtBookingRequest request) {
    return gameService.setCourtBooked(userId(jwt), id, request.booked());
  }

  private Long userId(Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject()).id();
  }
}
