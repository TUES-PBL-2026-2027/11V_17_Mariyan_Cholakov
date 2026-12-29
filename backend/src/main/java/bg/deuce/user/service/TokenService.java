package bg.deuce.user.service;

import bg.deuce.common.CurrentTokenVersionValidator;
import bg.deuce.user.domain.TokenHolder;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

/** Issues the access token a user sends with every later request. */
@Service
public class TokenService {

  static final Duration TOKEN_LIFETIME = Duration.ofHours(24);

  private final JwtEncoder encoder;
  private final Clock clock;

  public TokenService(JwtEncoder encoder, Clock clock) {
    this.encoder = encoder;
    this.clock = clock;
  }

  /**
   * The user id is the token subject. The version lets a token be refused before it expires, when
   * its user's version has been raised.
   */
  public String issueFor(TokenHolder holder) {
    Instant now = clock.instant();
    JwtClaimsSet claims =
        JwtClaimsSet.builder()
            .subject(String.valueOf(holder.userId()))
            .claim(CurrentTokenVersionValidator.VERSION_CLAIM, holder.tokenVersion())
            .issuedAt(now)
            .expiresAt(now.plus(TOKEN_LIFETIME))
            .build();
    JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
    return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
  }
}
