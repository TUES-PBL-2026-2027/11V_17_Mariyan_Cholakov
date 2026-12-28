package bg.deuce.tournament.web;

import bg.deuce.tournament.domain.TournamentDetails;
import bg.deuce.tournament.domain.TournamentLink;
import bg.deuce.tournament.domain.TournamentSummary;
import bg.deuce.tournament.service.TournamentService;
import bg.deuce.user.service.UserService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Tournaments themselves and their entries. */
@RestController
@RequestMapping("/api")
public class TournamentController {

  private final UserService userService;
  private final TournamentService tournamentService;

  public TournamentController(UserService userService, TournamentService tournamentService) {
    this.userService = userService;
    this.tournamentService = tournamentService;
  }

  @PostMapping("/groups/{groupId}/tournaments")
  @ResponseStatus(HttpStatus.CREATED)
  public TournamentDetails create(
      @AuthenticationPrincipal Jwt jwt,
      @PathVariable Long groupId,
      @Valid @RequestBody CreateTournamentRequest request) {
    return tournamentService.create(request.toNewTournament(groupId, userId(jwt)));
  }

  @GetMapping("/groups/{groupId}/tournaments")
  public List<TournamentSummary> list(
      @AuthenticationPrincipal Jwt jwt, @PathVariable Long groupId) {
    return tournamentService.listOfGroup(userId(jwt), groupId);
  }

  @GetMapping("/tournaments/{id}")
  public TournamentDetails get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return tournamentService.get(userId(jwt), id);
  }

  @GetMapping("/matches/{matchId}/tournament")
  public TournamentLink ofMatch(@AuthenticationPrincipal Jwt jwt, @PathVariable Long matchId) {
    return tournamentService.ofMatch(userId(jwt), matchId);
  }

  @DeleteMapping("/tournaments/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    tournamentService.delete(userId(jwt), id);
  }

  @PostMapping("/tournaments/{id}/entries")
  public TournamentDetails enter(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return tournamentService.enter(userId(jwt), id);
  }

  @DeleteMapping("/tournaments/{id}/entries")
  public TournamentDetails withdraw(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
    return tournamentService.withdraw(userId(jwt), id);
  }

  private Long userId(Jwt jwt) {
    return userService.getByTokenSubject(jwt.getSubject()).id();
  }
}
