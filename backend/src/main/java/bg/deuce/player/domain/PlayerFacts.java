package bg.deuce.player.domain;

import bg.deuce.rating.domain.PlayerRating;
import bg.deuce.user.domain.Profile;

/** What the user, profile, rating and match features each know about one player. */
public record PlayerFacts(
    Long id, String displayName, Profile profile, PlayerRating rating, int unagreedMatches) {}
