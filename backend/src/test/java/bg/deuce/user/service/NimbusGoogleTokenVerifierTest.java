package bg.deuce.user.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import bg.deuce.GoogleFake;
import bg.deuce.user.domain.GoogleIdentity;
import bg.deuce.user.domain.GoogleSignInUnavailableException;
import bg.deuce.user.domain.InvalidGoogleTokenException;
import java.io.IOException;
import java.net.ServerSocket;
import java.time.Clock;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class NimbusGoogleTokenVerifierTest {

  private GoogleFake google;

  @BeforeEach
  void startGoogle() {
    google = new GoogleFake();
  }

  @AfterEach
  void stopGoogle() {
    google.close();
  }

  @Test
  void verify_validToken_returnsTheIdentity() {
    String token = google.sign(google.claims("sub-1", "ivan@example.com").build());

    GoogleIdentity identity = verifier(GoogleFake.CLIENT_ID, google.jwkSetUri()).verify(token);

    assertThat(identity)
        .isEqualTo(new GoogleIdentity("sub-1", "ivan@example.com", true, "Ivan Petrov"));
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "   "})
  void verify_blankClientId_isUnavailableEvenForATokenWithABlankAudience(String clientId) {
    String token = google.sign(google.claims("sub-1", "ivan@example.com").audience("").build());

    assertThatThrownBy(() -> verifier(clientId, google.jwkSetUri()).verify(token))
        .isInstanceOf(GoogleSignInUnavailableException.class)
        .hasMessageContaining("not configured");
  }

  @Test
  void verify_keysCannotBeLoaded_isUnavailableAndKeepsTheCause() {
    String token = google.sign(google.claims("sub-1", "ivan@example.com").build());
    NimbusGoogleTokenVerifier unreachable = verifier(GoogleFake.CLIENT_ID, closedPortUri());

    assertThatThrownBy(() -> unreachable.verify(token))
        .isInstanceOf(GoogleSignInUnavailableException.class)
        .hasCauseInstanceOf(RuntimeException.class);
  }

  @Test
  void verify_badToken_isInvalidAndKeepsTheCause() {
    String token = google.signWithOtherKey(google.claims("sub-1", "ivan@example.com").build());

    assertThatThrownBy(() -> verifier(GoogleFake.CLIENT_ID, google.jwkSetUri()).verify(token))
        .isInstanceOf(InvalidGoogleTokenException.class)
        .hasCauseInstanceOf(RuntimeException.class);
  }

  private static NimbusGoogleTokenVerifier verifier(String clientId, String jwkSetUri) {
    return new NimbusGoogleTokenVerifier(clientId, jwkSetUri, Clock.systemUTC());
  }

  private static String closedPortUri() {
    try (ServerSocket socket = new ServerSocket(0)) {
      return "http://127.0.0.1:" + socket.getLocalPort() + "/certs";
    } catch (IOException e) {
      throw new IllegalStateException(e);
    }
  }
}
