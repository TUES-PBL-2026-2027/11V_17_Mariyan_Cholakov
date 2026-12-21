package bg.deuce.reliability.web;

import bg.deuce.reliability.domain.ReliabilityChange;
import bg.deuce.reliability.service.NoShowService;
import bg.deuce.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/games/{id}/no-shows")
public class NoShowController {

  private final UserService userService;
  private final NoShowService noShowService;

  public NoShowController(UserService userService, NoShowService noShowService) {
    this.userService = userService;
    this.noShowService = noShowService;
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public ReliabilityChange report(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long id,
      @Valid @RequestBody NoShowRequest request) {
    return noShowService.report(userId(jwt), id, request.userId());
  }

  private Long userId(Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject()).id();
  }
}
