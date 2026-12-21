package bg.deuce.club.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.user.repository.UserRepository;
import java.util.Comparator;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class DistrictControllerTest {

  private static final int SOFIA_DISTRICT_COUNT = 24;
  private static final String EMAIL = "ivan@example.com";
  private static final String PASSWORD = "correct horse";

  @Autowired private MockMvcTester mvc;
  @Autowired private UserRepository users;

  @BeforeEach
  void cleanUsers() {
    users.deleteAll();
  }

  @Test
  void list_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri("/api/districts").exchange()).hasStatus(401);
  }

  @Test
  void list_withToken_returnsAll24DistrictsOrderedByName() {
    MvcTestResult response =
        mvc.get()
            .uri("/api/districts")
            .header("Authorization", "Bearer " + registerAndLogin())
            .exchange();

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$").asArray().hasSize(SOFIA_DISTRICT_COUNT);
    assertThat(response).bodyJson().extractingPath("$[*].id").asArray().doesNotContainNull();
    List<?> names = (List<?>) assertThat(response).bodyJson().extractingPath("$[*].name").actual();
    assertThat(names).isSortedAccordingTo(Comparator.comparing(Object::toString));
    assertThat(names).doesNotContainNull().doesNotHaveDuplicates();
  }

  private String registerAndLogin() {
    String credentials =
        """
        {"email": "%s", "password": "%s"}
        """
            .formatted(EMAIL, PASSWORD);
    post(
        "/api/auth/register",
        """
        {"email": "%s", "password": "%s", "displayName": "Ivan"}
        """
            .formatted(EMAIL, PASSWORD));
    MvcTestResult login = post("/api/auth/login", credentials);
    return (String) assertThat(login).bodyJson().extractingPath("$.token").actual();
  }

  private MvcTestResult post(String uri, String json) {
    return mvc.post().uri(uri).contentType(MediaType.APPLICATION_JSON).content(json).exchange();
  }
}
