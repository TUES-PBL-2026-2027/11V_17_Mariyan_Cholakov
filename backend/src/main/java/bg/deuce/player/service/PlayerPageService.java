package bg.deuce.player.service;

import bg.deuce.match.domain.HeadToHead;
import bg.deuce.match.domain.Rivals;
import bg.deuce.match.service.HeadToHeadService;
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

  public PlayerPageService(
      UserService userService,
      ProfileService profileService,
      RatingService ratingService,
      HeadToHeadService headToHeadService) {
    this.userService = userService;
    this.profileService = profileService;
    this.ratingService = ratingService;
    this.headToHeadService = headToHeadService;
  }

  /**
   * A user without a profile, or no user at all, is "not found": such a player has no level or
   * rating to show.
   */
  public PlayerPage get(Long viewerId, Long playerId) {
    Profile profile = profileService.get(playerId);
    String displayName = userService.displayNames(List.of(playerId)).get(playerId);
    var facts = new PlayerFacts(playerId, displayName, profile, ratingService.currentOf(playerId));
    return PlayerPage.of(facts, headToHeadOf(viewerId, playerId));
  }

  // Nobody plays themself; their own page has no record to show.
  private HeadToHead headToHeadOf(Long viewerId, Long playerId) {
    return viewerId.equals(playerId)
        ? null
        : headToHeadService.between(new Rivals(viewerId, playerId));
  }
}
