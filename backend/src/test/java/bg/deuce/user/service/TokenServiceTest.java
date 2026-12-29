package bg.deuce.user.service;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.user.domain.User;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.util.ReflectionTestUtils;

class TokenServiceTest {

  private static final Instant NOW = Instant.parse("2026-12-18T10:00:00Z");

  private final SecretKeySpec key =
      new SecretKeySpec(
          "test-only-secret-that-is-long-enough-for-hs256".getBytes(StandardCharsets.UTF_8),
          "HmacSHA256");

  @Test
  void issueFor_user_producesSignedTokenWithIdAndExpiry() {
    TokenService service =
        new TokenService(
            new NimbusJwtEncoder(new ImmutableSecret<>(key)), Clock.fixed(NOW, ZoneOffset.UTC));
    var user = User.withPassword("ivan@example.com", "hash", "Ivan");
    ReflectionTestUtils.setField(user, "id", 42L);

    ReflectionTestUtils.setField(user, "tokenVersion", 3);

    String token = service.issueFor(user.tokenHolder());

    // The decoder checks the signature, so this also proves the key and algorithm match. Expiry is
    // checked against the fixed clock below, not the real one, so the time validator is turned off.
    NimbusJwtDecoder decoder =
        NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
    decoder.setJwtValidator(jwt -> OAuth2TokenValidatorResult.success());
    Jwt jwt = decoder.decode(token);
    assertThat(jwt.getSubject()).isEqualTo("42");
    assertThat(jwt.<Long>getClaim("ver")).isEqualTo(3L);
    assertThat(jwt.getIssuedAt()).isEqualTo(NOW);
    assertThat(jwt.getExpiresAt()).isEqualTo(NOW.plus(TokenService.TOKEN_LIFETIME));
  }
}
