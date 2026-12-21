package bg.deuce.ranking.web;

import bg.deuce.ranking.domain.RankingPage;
import bg.deuce.ranking.service.RankingService;
import bg.deuce.user.service.UserService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/rankings")
public class RankingController {

  private final UserService userService;
  private final RankingService rankingService;

  public RankingController(UserService userService, RankingService rankingService) {
    this.userService = userService;
    this.rankingService = rankingService;
  }

  @GetMapping
  public RankingPage get(@AuthenticationPrincipal Jwt jwt, RankingRequest request) {
    return rankingService.rank(userId(jwt), request.toQuery());
  }

  private Long userId(Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject()).id();
  }
}
