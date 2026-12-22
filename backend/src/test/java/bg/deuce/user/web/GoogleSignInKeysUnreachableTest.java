package bg.deuce.user.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.GoogleFake;
import bg.deuce.TestcontainersConfiguration;
import java.io.IOException;
import java.net.ServerSocket;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class GoogleSignInKeysUnreachableTest {

  @Autowired private MockMvcTester mvc;

  @DynamicPropertySource
  static void google(DynamicPropertyRegistry registry) {
    registry.add("deuce.google.client-id", () -> GoogleFake.CLIENT_ID);
    registry.add("deuce.google.jwk-set-uri", () -> "http://127.0.0.1:" + closedPort() + "/certs");
  }

  @Test
  void signIn_whenGoogleKeysCannotBeLoaded_returnsServiceUnavailable() {
    MvcTestResult response =
        mvc.post()
            .uri("/api/auth/google")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"idToken\": \"%s\"}".formatted(validToken()))
            .exchange();

    assertThat(response).hasStatus(503);
  }

  private static String validToken() {
    try (GoogleFake google = new GoogleFake()) {
      return google.sign(google.claims("subject", "ivan@example.com").build());
    }
  }

  /** A port that was free a moment ago, so connecting to it is refused at once. */
  private static int closedPort() {
    try (ServerSocket socket = new ServerSocket(0)) {
      return socket.getLocalPort();
    } catch (IOException e) {
      throw new IllegalStateException(e);
    }
  }
}
