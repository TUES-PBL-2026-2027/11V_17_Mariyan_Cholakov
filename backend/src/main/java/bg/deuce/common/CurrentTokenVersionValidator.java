package bg.deuce.common;

import java.util.OptionalInt;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;

/**
 * Refuses a token whose version is no longer its user's. It is part of decoding the token, so no
 * endpoint can be reached without it.
 */
public class CurrentTokenVersionValidator implements OAuth2TokenValidator<Jwt> {

  public static final String VERSION_CLAIM = "ver";

  private static final OAuth2Error OUTDATED =
      new OAuth2Error("invalid_token", "The token is no longer valid", null);

  private final TokenVersions versions;

  public CurrentTokenVersionValidator(TokenVersions versions) {
    this.versions = versions;
  }

  @Override
  public OAuth2TokenValidatorResult validate(Jwt token) {
    return isCurrent(token)
        ? OAuth2TokenValidatorResult.success()
        : OAuth2TokenValidatorResult.failure(OUTDATED);
  }

  private boolean isCurrent(Jwt token) {
    if (!(token.getClaim(VERSION_CLAIM) instanceof Number claimed)) {
      return false;
    }
    OptionalInt current = currentVersionOf(token.getSubject());
    return current.isPresent() && current.getAsInt() == claimed.longValue();
  }

  private OptionalInt currentVersionOf(String subject) {
    try {
      return versions.currentFor(Long.valueOf(subject));
    } catch (NumberFormatException e) {
      return OptionalInt.empty();
    }
  }
}
