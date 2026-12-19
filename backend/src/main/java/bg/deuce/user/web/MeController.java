package bg.deuce.user.web;

import bg.deuce.user.domain.Account;
import bg.deuce.user.service.UserService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The signed-in user's own data. */
@RestController
@RequestMapping("/api/me")
public class MeController {

  private final UserService userService;

  public MeController(UserService userService) {
    this.userService = userService;
  }

  @GetMapping
  public Account me(@AuthenticationPrincipal Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject());
  }
}
