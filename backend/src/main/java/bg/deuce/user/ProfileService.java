package bg.deuce.user;

import bg.deuce.club.DistrictService;
import bg.deuce.rating.Ntrp;
import bg.deuce.rating.RatingService;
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
  public PlayerProfile save(Long userId, ProfileRequest request) {
    // Validated first so a bad NTRP is refused before anything is read or written.
    var ntrp = Ntrp.validate(request.ntrp());
    var district = districts.getById(request.districtId());

    var existing = profiles.findByUserId(userId);
    if (existing.isPresent()) {
      var profile = existing.get();
      profile.update(ntrp, request.birthYear(), district);
      return profile;
    }
    PlayerProfile created;
    try {
      // Flushed now so a clash with a parallel first save surfaces here and not at commit.
      created =
          profiles.saveAndFlush(PlayerProfile.create(userId, ntrp, request.birthYear(), district));
    } catch (DataIntegrityViolationException e) {
      // Both requests saw "no profile yet"; the unique index on user_id let only one through.
      throw new ProfileSavedConcurrentlyException();
    }
    ratings.seedFor(userId, ntrp);
    return created;
  }

  @Transactional(readOnly = true)
  public PlayerProfile get(Long userId) {
    return profiles.findByUserId(userId).orElseThrow(ProfileNotFoundException::new);
  }
}
