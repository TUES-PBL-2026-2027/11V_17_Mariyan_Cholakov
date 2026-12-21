package bg.deuce.match.web;

import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.service.ConfirmationService;
import bg.deuce.user.service.UserService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/matches")
public class ConfirmationController {

  private final UserService userService;
  private final ConfirmationService confirmationService;

  public ConfirmationController(UserService userService, ConfirmationService confirmationService) {
    this.userService = userService;
    this.confirmationService = confirmationService;
  }

  @PostMapping("/{id}/confirm")
  public MatchDetails confirm(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return confirmationService.confirm(userId(jwt), id);
  }

  private Long userId(Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject()).id();
  }
}
