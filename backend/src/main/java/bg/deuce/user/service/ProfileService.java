package bg.deuce.user.service;

import bg.deuce.club.domain.District;
import bg.deuce.club.service.DistrictService;
import bg.deuce.rating.domain.Ntrp;
import bg.deuce.rating.service.RatingService;
import bg.deuce.user.domain.PlayerProfile;
import bg.deuce.user.domain.Profile;
import bg.deuce.user.domain.ProfileData;
import bg.deuce.user.domain.ProfileNotFoundException;
import bg.deuce.user.domain.ProfileSavedConcurrentlyException;
import bg.deuce.user.repository.PlayerProfileRepository;
import java.util.Optional;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Creating and changing a player's own profile. */
@Service
public class ProfileService {

  private final PlayerProfileRepository profiles;
  private final DistrictService districts;
  private final RatingService ratings;

  public ProfileService(
      PlayerProfileRepository profiles, DistrictService districts, RatingService ratings) {
    this.profiles = profiles;
    this.districts = districts;
    this.ratings = ratings;
  }

  /**
   * Creates the profile on the first call and updates it later. The starting rating is seeded only
   * when the profile is created: if every edit re-seeded it, a player could reset their rating by
   * changing their NTRP. Profile and rating are saved in one transaction.
   */
  @Transactional
  public Profile save(Long userId, ProfileData data) {
    // Validated first so a bad NTRP is refused before anything is read or written.
    var valid = new ProfileData(Ntrp.validate(data.ntrp()), data.birthYear(), data.districtId());
    District district = districts.getById(valid.districtId());

    Optional<PlayerProfile> existing = profiles.findByUserId(userId);
    if (existing.isPresent()) {
      PlayerProfile profile = existing.get();
      profile.update(valid, district);
      return Profile.from(profile);
    }
    PlayerProfile created;
    try {
      // Flushed now so a clash with a parallel first save surfaces here and not at commit.
      created = profiles.saveAndFlush(PlayerProfile.create(userId, valid, district));
    } catch (DataIntegrityViolationException e) {
      // Both requests saw "no profile yet"; the unique index on user_id let only one through.
      throw new ProfileSavedConcurrentlyException();
    }
    ratings.seedFor(userId, valid.ntrp());
    return Profile.from(created);
  }

  @Transactional(readOnly = true)
  public Profile get(Long userId) {
    return profiles
        .findByUserId(userId)
        .map(Profile::from)
        .orElseThrow(ProfileNotFoundException::new);
  }

  /**
   * Moves the player's reliability score by the change and keeps it between 0 and 100. Returns
   * false when the player has no profile, which is not an error: a profile is needed to join a game
   * at all, so such a player has no score to move.
   */
  @Transactional
  public boolean adjustReliability(Long userId, int change) {
    return profiles
        .findByUserIdForUpdate(userId)
        .map(profile -> adjust(profile, change))
        .orElse(false);
  }

  private boolean adjust(PlayerProfile profile, int change) {
    profile.adjustReliability(change);
    return true;
  }
}
