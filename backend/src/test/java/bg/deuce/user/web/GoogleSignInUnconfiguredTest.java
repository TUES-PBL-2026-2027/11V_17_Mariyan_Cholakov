package bg.deuce.user.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** Blanks the client id on purpose: a developer's own .env file may well set one. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest(properties = "deuce.google.client-id=")
@AutoConfigureMockMvc
class GoogleSignInUnconfiguredTest {

  @Autowired private MockMvcTester mvc;
  @Autowired private UserRepository users;

  @Test
  void signIn_withoutClientId_returnsServiceUnavailable() {
    MvcTestResult response =
        mvc.post()
            .uri("/api/auth/google")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"idToken\": \"a.b.c\"}")
            .exchange();

    assertThat(response).hasStatus(503);
    assertThat(response)
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo("Google sign-in is not configured on this server");
    assertThat(users.count()).isZero();
  }
}
