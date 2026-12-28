package bg.deuce.match.web;

import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.domain.MatchPage;
import bg.deuce.match.service.MatchQueryService;
import bg.deuce.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class MatchController {

  private final UserService userService;
  private final MatchQueryService queryService;

  public MatchController(UserService userService, MatchQueryService queryService) {
    this.userService = userService;
    this.queryService = queryService;
  }

  @GetMapping("/matches/{id}")
  public MatchDetails get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return queryService.get(userId(jwt), id);
  }

  @GetMapping("/me/matches")
  public MatchPage mine(@AuthenticationPrincipal Jwt jwt, @Valid MatchListRequest request) {
    return queryService.listOf(userId(jwt), request.toFilter());
  }

  private Long userId(Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject()).id();
  }
}
