package bg.deuce.player.web;

import bg.deuce.player.domain.MyGamesPage;
import bg.deuce.player.domain.PlayerPage;
import bg.deuce.player.service.PlayerGamesService;
import bg.deuce.player.service.PlayerPageService;
import bg.deuce.user.service.UserService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class PlayerController {

  private final UserService userService;
  private final PlayerGamesService gamesService;
  private final PlayerPageService pageService;

  public PlayerController(
      UserService userService, PlayerGamesService gamesService, PlayerPageService pageService) {
    this.userService = userService;
    this.gamesService = gamesService;
    this.pageService = pageService;
  }

  @GetMapping("/me/games")
  public MyGamesPage myGames(@AuthenticationPrincipal Jwt jwt, MyGamesRequest request) {
    return gamesService.listOf(userId(jwt), request.toFilter());
  }

  @GetMapping("/players/{id}")
  public PlayerPage player(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return pageService.get(userId(jwt), id);
  }

  private Long userId(Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject()).id();
  }
}
