package bg.deuce;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

/** Errors the server itself answers. MockMvc never renders the error page, so this needs a port. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ErrorPageTest {

  @LocalServerPort private int port;

  @Test
  void refusedUrl_withoutToken_keepsItsOwnStatusInsteadOfUnauthorized()
      throws IOException, InterruptedException {
    // The security firewall refuses a double slash with a 400 before any controller runs.
    URI doubleSlash = URI.create("http://localhost:" + port + "/api/public/games//x");

    try (HttpClient client = HttpClient.newHttpClient()) {
      HttpResponse<String> response =
          client.send(
              HttpRequest.newBuilder(doubleSlash).build(), HttpResponse.BodyHandlers.ofString());

      assertThat(response.statusCode()).isEqualTo(400);
    }
  }
}
