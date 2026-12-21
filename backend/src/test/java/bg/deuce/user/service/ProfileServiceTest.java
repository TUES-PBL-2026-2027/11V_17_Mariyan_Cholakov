package bg.deuce.user.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import bg.deuce.club.domain.District;
import bg.deuce.club.domain.DistrictNotFoundException;
import bg.deuce.club.service.DistrictService;
import bg.deuce.rating.domain.InvalidNtrpException;
import bg.deuce.rating.service.RatingService;
import bg.deuce.user.domain.PlayerProfile;
import bg.deuce.user.domain.Profile;
import bg.deuce.user.domain.ProfileData;
import bg.deuce.user.domain.ProfileNotFoundException;
import bg.deuce.user.domain.ProfileSavedConcurrentlyException;
import bg.deuce.user.repository.PlayerProfileRepository;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

class ProfileServiceTest {

  private static final Long USER_ID = 7L;
  private static final Long DISTRICT_ID = 3L;

  private final PlayerProfileRepository profiles = mock(PlayerProfileRepository.class);
  private final DistrictService districts = mock(DistrictService.class);
  private final RatingService ratings = mock(RatingService.class);
  private final District district = mock(District.class);
  private ProfileService service;

  @BeforeEach
  void setUp() {
    service = new ProfileService(profiles, districts, ratings);
    when(districts.getById(DISTRICT_ID)).thenReturn(district);
    when(profiles.saveAndFlush(any(PlayerProfile.class))).thenAnswer(call -> call.getArgument(0));
  }

  @Test
  void save_firstCall_createsProfileAndSeedsRatingOnce() {
    when(profiles.findByUserId(USER_ID)).thenReturn(Optional.empty());

    Profile saved = service.save(USER_ID, request("3.5", 1990));

    assertThat(saved.ntrp()).isEqualByComparingTo("3.5");
    assertThat(saved.birthYear()).isEqualTo(1990);
    verify(profiles).saveAndFlush(any(PlayerProfile.class));
    verify(ratings, times(1)).seedFor(USER_ID, new BigDecimal("3.5"));
  }

  @Test
  void save_secondCall_updatesFieldsAndDoesNotSeedAgain() {
    PlayerProfile existing =
        PlayerProfile.create(
            USER_ID, new ProfileData(new BigDecimal("3.5"), 1990, district.getId()), district);
    when(profiles.findByUserId(USER_ID)).thenReturn(Optional.of(existing));

    Profile saved = service.save(USER_ID, request("4.5", 1985));

    assertThat(saved.ntrp()).isEqualByComparingTo("4.5");
    assertThat(existing.getNtrp()).isEqualByComparingTo("4.5");
    assertThat(existing.getBirthYear()).isEqualTo(1985);
    verify(profiles, never()).saveAndFlush(any());
    verifyNoInteractions(ratings);
  }

  @Test
  void save_parallelFirstSave_throwsConflictAndSeedsNoRating() {
    when(profiles.findByUserId(USER_ID)).thenReturn(Optional.empty());
    when(profiles.saveAndFlush(any(PlayerProfile.class)))
        .thenThrow(new DataIntegrityViolationException("duplicate user_id"));

    assertThatThrownBy(() -> service.save(USER_ID, request("3.5", 1990)))
        .isInstanceOf(ProfileSavedConcurrentlyException.class);
    verifyNoInteractions(ratings);
  }

  @Test
  void save_unknownDistrict_isRejectedAndSavesNothing() {
    when(districts.getById(99L)).thenThrow(new DistrictNotFoundException(99L));

    assertThatThrownBy(
            () -> service.save(USER_ID, new ProfileData(new BigDecimal("3.5"), 1990, 99L)))
        .isInstanceOf(DistrictNotFoundException.class);
    verify(profiles, never()).saveAndFlush(any());
    verifyNoInteractions(ratings);
  }

  @Test
  void save_invalidNtrp_isRejectedBeforeAnythingIsSaved() {
    assertThatThrownBy(() -> service.save(USER_ID, request("3.3", 1990)))
        .isInstanceOf(InvalidNtrpException.class);
    verifyNoInteractions(profiles, districts, ratings);
  }

  @Test
  void get_noProfile_throwsProfileNotFound() {
    when(profiles.findByUserId(USER_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.get(USER_ID)).isInstanceOf(ProfileNotFoundException.class);
  }

  private static ProfileData request(String ntrp, int birthYear) {
    return new ProfileData(new BigDecimal(ntrp), birthYear, DISTRICT_ID);
  }
}
