package bg.deuce.match.web;

import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.service.DisputeService;
import bg.deuce.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/matches")
public class DisputeController {

  private final UserService userService;
  private final DisputeService disputeService;

  public DisputeController(UserService userService, DisputeService disputeService) {
    this.userService = userService;
    this.disputeService = disputeService;
  }

  @PostMapping("/{id}/dispute")
  public MatchDetails dispute(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long id,
      @Valid @RequestBody DisputeRequest request) {
    return disputeService.dispute(userId(jwt), id, request.toReport());
  }

  @PostMapping("/{id}/dispute/accept")
  public MatchDetails accept(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return disputeService.accept(userId(jwt), id);
  }

  @PostMapping("/{id}/dispute/reject")
  public MatchDetails reject(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return disputeService.reject(userId(jwt), id);
  }

  private Long userId(Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject()).id();
  }
}
