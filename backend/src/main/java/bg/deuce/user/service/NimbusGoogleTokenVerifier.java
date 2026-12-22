package bg.deuce.user.service;

import bg.deuce.user.domain.GoogleIdentity;
import bg.deuce.user.domain.GoogleSignInUnavailableException;
import bg.deuce.user.domain.GoogleTokenVerifier;
import bg.deuce.user.domain.InvalidGoogleTokenException;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.jwk.source.JWKSourceBuilder;
import com.nimbusds.jose.proc.SecurityContext;
import com.nimbusds.jose.util.DefaultResourceRetriever;
import java.net.MalformedURLException;
import java.net.URI;
import java.time.Clock;
import java.util.List;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;

/**
 * Checks Google ID tokens against Google's public keys: signature (RS256 only), expiry, issuer and
 * audience. The decoder stays private to this class. As a bean it would replace the HS256 decoder
 * the API uses for its own tokens, and a Google token would then open the API.
 */
@Component
public class NimbusGoogleTokenVerifier implements GoogleTokenVerifier {

  // Google writes the issuer both ways.
  private static final Set<String> ISSUERS =
      Set.of("https://accounts.google.com", "accounts.google.com");

  // Without limits a stalled Google endpoint would hold a request thread for as long as it likes.
  private static final int TIMEOUT_MILLIS = 5_000;

  // Google's key set is a couple of kilobytes; anything near this size is not it.
  private static final int MAX_KEY_SET_BYTES = 64 * 1024;

  private final String clientId;
  private final JwtDecoder decoder;

  public NimbusGoogleTokenVerifier(
      @Value("${deuce.google.client-id:}") String clientId,
      @Value("${deuce.google.jwk-set-uri}") String jwkSetUri,
      Clock clock) {
    this.clientId = clientId.strip();
    this.decoder = buildDecoder(jwkSetUri, this.clientId, clock);
  }

  @Override
  public GoogleIdentity verify(String idToken) {
    // A blank audience must never be compared with anything, so nothing is checked at all.
    if (clientId.isEmpty()) {
      throw GoogleSignInUnavailableException.notConfigured();
    }
    return identityOf(decode(idToken));
  }

  private Jwt decode(String idToken) {
    try {
      return decoder.decode(idToken);
    } catch (BadJwtException e) {
      throw new InvalidGoogleTokenException(e);
    } catch (JwtException e) {
      // Not a bad token: Google's keys could not be loaded.
      throw GoogleSignInUnavailableException.keysUnreachable(e);
    }
  }

  private static GoogleIdentity identityOf(Jwt jwt) {
    String subject = jwt.getSubject();
    String email = jwt.getClaimAsString("email");
    if (subject == null || email == null) {
      throw new InvalidGoogleTokenException();
    }
    // Google has sent this claim both as a boolean and as the text "true".
    Object verifiedClaim = jwt.getClaim("email_verified");
    boolean verified = Boolean.parseBoolean(String.valueOf(verifiedClaim));
    return new GoogleIdentity(subject, email, verified, jwt.getClaimAsString("name"));
  }

  private static JwtDecoder buildDecoder(String jwkSetUri, String clientId, Clock clock) {
    NimbusJwtDecoder decoder =
        NimbusJwtDecoder.withJwkSource(keySource(jwkSetUri))
            .jwsAlgorithm(SignatureAlgorithm.RS256)
            .build();
    JwtTimestampValidator timestamps = new JwtTimestampValidator();
    timestamps.setClock(clock);
    decoder.setJwtValidator(
        new DelegatingOAuth2TokenValidator<>(
            timestamps, issuerValidator(), audienceValidator(clientId)));
    return decoder;
  }

  private static OAuth2TokenValidator<Jwt> issuerValidator() {
    // The issuer claim is a URL object or a plain string depending on how it is written.
    return new JwtClaimValidator<Object>(
        "iss", issuer -> issuer != null && ISSUERS.contains(issuer.toString()));
  }

  private static OAuth2TokenValidator<Jwt> audienceValidator(String clientId) {
    return new JwtClaimValidator<List<String>>(
        "aud", audience -> audience != null && audience.contains(clientId));
  }

  private static JWKSource<SecurityContext> keySource(String jwkSetUri) {
    try {
      DefaultResourceRetriever retriever =
          new DefaultResourceRetriever(TIMEOUT_MILLIS, TIMEOUT_MILLIS, MAX_KEY_SET_BYTES);
      return JWKSourceBuilder.create(URI.create(jwkSetUri).toURL(), retriever).build();
    } catch (MalformedURLException e) {
      throw new IllegalStateException("deuce.google.jwk-set-uri is not a valid URL", e);
    }
  }
}
