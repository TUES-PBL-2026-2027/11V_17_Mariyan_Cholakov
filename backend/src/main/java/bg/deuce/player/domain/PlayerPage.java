package bg.deuce.player.domain;

import bg.deuce.match.domain.HeadToHead;
import bg.deuce.rating.domain.LevelProgress;
import bg.deuce.user.domain.Profile;
import java.math.BigDecimal;

/**
 * What anyone signed in may see of a player. Left out on purpose: the email and the birth year. The
 * head-to-head is null when the player is the viewer. {@code ntrp} is the level the player picked;
 * {@code levelProgress} is the level their rating has reached, null while the rating is
 * provisional. {@code unagreedMatches} counts the player's voided matches, so that someone whose
 * scores keep ending without agreement can be recognised.
 */
public record PlayerPage(
    Long id,
    String displayName,
    BigDecimal ntrp,
    String districtName,
    int reliability,
    BigDecimal rating,
    boolean provisional,
    int ratedMatches,
    LevelProgress levelProgress,
    int unagreedMatches,
    HeadToHead headToHead) {

  /** The head-to-head is null for the viewer's own page. */
  public static PlayerPage of(PlayerFacts facts, HeadToHead headToHead) {
    Profile profile = facts.profile();
    return new PlayerPage(
        facts.id(),
        facts.displayName(),
        profile.ntrp(),
        profile.districtName(),
        profile.reliability(),
        facts.rating().rating(),
        facts.rating().provisional(),
        facts.rating().ratedMatches(),
        facts.rating().levelProgress(),
        facts.unagreedMatches(),
        headToHead);
  }
}
