package bg.deuce.tournament.web;

import bg.deuce.match.domain.MatchDetails;
import bg.deuce.tournament.domain.Bracket;
import bg.deuce.tournament.domain.MatchRef;
import bg.deuce.tournament.service.BracketService;
import bg.deuce.tournament.service.DrawService;
import bg.deuce.tournament.service.TournamentMatchService;
import bg.deuce.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The draw of a tournament and its matches. */
@RestController
@RequestMapping("/api/tournaments/{id}")
public class DrawController {

  private final UserService userService;
  private final DrawService drawService;
  private final BracketService bracketService;
  private final TournamentMatchService matchService;

  public DrawController(
      UserService userService,
      DrawService drawService,
      BracketService bracketService,
      TournamentMatchService matchService) {
    this.userService = userService;
    this.drawService = drawService;
    this.bracketService = bracketService;
    this.matchService = matchService;
  }

  @PostMapping("/draw")
  public Bracket draw(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long id,
      @Valid @RequestBody DrawRequest request) {
    return drawService.draw(userId(jwt), id, request.toDraw());
  }

  @GetMapping("/bracket")
  public Bracket bracket(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return bracketService.get(userId(jwt), id);
  }

  @PutMapping("/matches/{matchId}/slot")
  public Bracket move(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long id,
      @PathVariable Long matchId,
      @Valid @RequestBody SlotRequest request) {
    Long userId = userId(jwt);
    matchService.move(userId, new MatchRef(id, matchId), request.toChange());
    return bracketService.get(userId, id);
  }

  @PostMapping("/matches/{matchId}/walkover")
  public Bracket walkOver(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long id,
      @PathVariable Long matchId,
      @Valid @RequestBody WalkoverRequest request) {
    Long userId = userId(jwt);
    matchService.walkOver(userId, new MatchRef(id, matchId), request.winnerId());
    return bracketService.get(userId, id);
  }

  @PostMapping("/matches/{matchId}/confirm")
  public Bracket confirm(
      @AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @PathVariable Long matchId) {
    Long userId = userId(jwt);
    matchService.confirm(userId, new MatchRef(id, matchId));
    return bracketService.get(userId, id);
  }

  @PostMapping("/matches/{matchId}/result")
  @ResponseStatus(HttpStatus.CREATED)
  public MatchDetails enterResult(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long id,
      @PathVariable Long matchId,
      @Valid @RequestBody TournamentResultRequest request) {
    return matchService.enterResult(userId(jwt), new MatchRef(id, matchId), request.toScore());
  }

  private Long userId(Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject()).id();
  }
}
