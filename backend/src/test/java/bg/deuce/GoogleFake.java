package bg.deuce;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;

/**
 * A stand-in for Google in tests: a local server publishing a key set, and ID tokens signed with
 * the matching private key. The real verifier runs against it unchanged.
 */
public final class GoogleFake implements AutoCloseable {

  public static final String CLIENT_ID = "deuce-test-client.apps.googleusercontent.com";
  public static final String ISSUER = "https://accounts.google.com";

  private static final int RSA_KEY_BITS = 2048;
  private static final String KEY_ID = "test-key";

  private final RSAKey key;
  private final HttpServer server;

  public GoogleFake() {
    this.key = generateKey(KEY_ID);
    this.server = startServer(new JWKSet(key.toPublicJWK()).toString());
  }

  public String jwkSetUri() {
    return "http://127.0.0.1:" + server.getAddress().getPort() + "/certs";
  }

  /** A valid token's claims: right issuer and audience, verified email, valid for one hour. */
  public JWTClaimsSet.Builder claims(String subject, String email) {
    Instant now = Instant.now();
    return new JWTClaimsSet.Builder()
        .issuer(ISSUER)
        .audience(CLIENT_ID)
        .subject(subject)
        .claim("email", email)
        .claim("email_verified", true)
        .claim("name", "Ivan Petrov")
        .issueTime(Date.from(now))
        .expirationTime(Date.from(now.plus(Duration.ofHours(1))));
  }

  public String sign(JWTClaimsSet claims) {
    return signWith(key, claims);
  }

  /** Signed with a key the key set does not contain, but with the right key id. */
  public String signWithOtherKey(JWTClaimsSet claims) {
    return signWith(generateKey(KEY_ID), claims);
  }

  /** Signed with a key whose id the key set does not list. */
  public String signWithUnknownKeyId(JWTClaimsSet claims) {
    return signWith(generateKey("unknown-key"), claims);
  }

  @Override
  public void close() {
    server.stop(0);
  }

  private static String signWith(RSAKey signingKey, JWTClaimsSet claims) {
    try {
      JWSHeader header =
          new JWSHeader.Builder(JWSAlgorithm.RS256).keyID(signingKey.getKeyID()).build();
      SignedJWT jwt = new SignedJWT(header, claims);
      jwt.sign(new RSASSASigner(signingKey));
      return jwt.serialize();
    } catch (JOSEException e) {
      throw new IllegalStateException(e);
    }
  }

  private static RSAKey generateKey(String keyId) {
    try {
      return new RSAKeyGenerator(RSA_KEY_BITS).keyID(keyId).generate();
    } catch (JOSEException e) {
      throw new IllegalStateException(e);
    }
  }

  private static HttpServer startServer(String jwkSetJson) {
    try {
      InetSocketAddress loopback = new InetSocketAddress(InetAddress.getLoopbackAddress(), 0);
      HttpServer server = HttpServer.create(loopback, 0);
      byte[] body = jwkSetJson.getBytes(StandardCharsets.UTF_8);
      server.createContext(
          "/certs",
          exchange -> {
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
          });
      server.start();
      return server;
    } catch (IOException e) {
      throw new IllegalStateException(e);
    }
  }
}
