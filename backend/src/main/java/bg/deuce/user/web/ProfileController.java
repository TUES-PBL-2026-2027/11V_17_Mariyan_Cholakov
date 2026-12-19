package bg.deuce.user.web;

import bg.deuce.user.domain.Profile;
import bg.deuce.user.domain.ProfileData;
import bg.deuce.user.service.ProfileService;
import bg.deuce.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The signed-in player's own profile. */
@RestController
@RequestMapping("/api/me/profile")
public class ProfileController {

  private final UserService userService;
  private final ProfileService profileService;

  public ProfileController(UserService userService, ProfileService profileService) {
    this.userService = userService;
    this.profileService = profileService;
  }

  @GetMapping
  public Profile get(@AuthenticationPrincipal Jwt jwt) {
    Long userId = userService.getByTokenSubject(jwt.getSubject()).id();
    return profileService.get(userId);
  }

  @PutMapping
  public Profile save(
      @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProfileRequest request) {
    Long userId = userService.getByTokenSubject(jwt.getSubject()).id();
    var data = new ProfileData(request.ntrp(), request.birthYear(), request.districtId());
    return profileService.save(userId, data);
  }
}
