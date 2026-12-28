package bg.deuce.player.service;

import bg.deuce.match.domain.HeadToHead;
import bg.deuce.match.domain.Rivals;
import bg.deuce.match.service.HeadToHeadService;
import bg.deuce.match.service.MatchQueryService;
import bg.deuce.player.domain.PlayerFacts;
import bg.deuce.player.domain.PlayerPage;
import bg.deuce.rating.service.RatingService;
import bg.deuce.user.domain.Profile;
import bg.deuce.user.service.ProfileService;
import bg.deuce.user.service.UserService;
import java.util.List;
import org.springframework.stereotype.Service;

/** A player's page, put together from the user, rating and match features. */
@Service
public class PlayerPageService {

  private final UserService userService;
  private final ProfileService profileService;
  private final RatingService ratingService;
  private final HeadToHeadService headToHeadService;
  private final MatchQueryService matchQueryService;

  public PlayerPageService(
      UserService userService,
      ProfileService profileService,
      RatingService ratingService,
      HeadToHeadService headToHeadService,
      MatchQueryService matchQueryService) {
    this.userService = userService;
    this.profileService = profileService;
    this.ratingService = ratingService;
    this.headToHeadService = headToHeadService;
    this.matchQueryService = matchQueryService;
  }

  /**
   * A user without a profile, or no user at all, is "not found": such a player has no level or
   * rating to show.
   */
  public PlayerPage get(Long viewerId, Long playerId) {
    Profile profile = profileService.get(playerId);
    String displayName = userService.displayNames(List.of(playerId)).get(playerId);
    var rating = ratingService.currentOf(playerId);
    int unagreed = matchQueryService.countUnagreed(playerId);
    var facts = new PlayerFacts(playerId, displayName, profile, rating, unagreed);
    return PlayerPage.of(facts, headToHeadOf(viewerId, playerId));
  }

  // Nobody plays themself; their own page has no record to show.
  private HeadToHead headToHeadOf(Long viewerId, Long playerId) {
    return viewerId.equals(playerId)
        ? null
        : headToHeadService.between(new Rivals(viewerId, playerId));
  }
}
