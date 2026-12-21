package bg.deuce;

import static org.assertj.core.api.Assertions.assertThat;

import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** Registers a user through the API and returns a bearer token, for tests that need several. */
public final class AuthTestSupport {

  public static final String PASSWORD = "correct horse";

  private final MockMvcTester mvc;

  public AuthTestSupport(MockMvcTester mvc) {
    this.mvc = mvc;
  }

  /** Returns the value for an Authorization header. */
  public String registerAndLogin(String email, String displayName) {
    post(
        "/api/auth/register",
        """
        {"email": "%s", "password": "%s", "displayName": "%s"}
        """
            .formatted(email, PASSWORD, displayName));
    MvcTestResult login =
        post(
            "/api/auth/login",
            """
            {"email": "%s", "password": "%s"}
            """
                .formatted(email, PASSWORD));
    return "Bearer " + assertThat(login).bodyJson().extractingPath("$.token").actual();
  }

  /** Posting and joining games needs a profile. */
  public String registerPlayer(String email, String displayName, long districtId) {
    String token = registerAndLogin(email, displayName);
    MvcTestResult saved =
        mvc.put()
            .uri("/api/me/profile")
            .header("Authorization", token)
            .contentType(MediaType.APPLICATION_JSON)
            .content(
                """
                {"ntrp": 3.5, "birthYear": 1990, "districtId": %d}
                """
                    .formatted(districtId))
            .exchange();
    assertThat(saved).hasStatusOk();
    return token;
  }

  private MvcTestResult post(String uri, String json) {
    return mvc.post().uri(uri).contentType(MediaType.APPLICATION_JSON).content(json).exchange();
  }
}
