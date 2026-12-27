package bg.deuce.match.web;

import bg.deuce.match.domain.GameResultStatus;
import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.service.ResultService;
import bg.deuce.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Entering results. The paths belong to games and groups, the code to matches. */
@RestController
@RequestMapping("/api")
public class ResultController {

  private final UserService userService;
  private final ResultService resultService;

  public ResultController(UserService userService, ResultService resultService) {
    this.userService = userService;
    this.resultService = resultService;
  }

  @GetMapping("/games/{id}/result")
  public GameResultStatus gameResult(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return resultService.statusOf(userId(jwt), id);
  }

  @PostMapping("/games/{id}/result")
  @ResponseStatus(HttpStatus.CREATED)
  public MatchDetails enterGameResult(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long id,
      @Valid @RequestBody GameResultRequest request) {
    return resultService.enterGameResult(userId(jwt), id, request.toResult());
  }

  @PostMapping("/groups/{id}/past-results")
  @ResponseStatus(HttpStatus.CREATED)
  public MatchDetails enterPastResult(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long id,
      @Valid @RequestBody PastResultRequest request) {
    return resultService.enterPastResult(userId(jwt), id, request.toResult());
  }

  private Long userId(Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject()).id();
  }
}
