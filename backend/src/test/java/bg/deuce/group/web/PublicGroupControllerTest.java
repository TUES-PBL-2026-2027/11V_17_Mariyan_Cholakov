package bg.deuce.group.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class PublicGroupControllerTest {

  @Autowired private MockMvcTester mvc;
  @Autowired private JdbcTemplate jdbc;

  private String ivan;
  private String maria;
  private long groupId;
  private String code;

  @BeforeEach
  void setUp() {
    cleanUp();
    var auth = new AuthTestSupport(mvc);
    ivan = auth.registerAndLogin("ivan@example.com", "Ivan");
    maria = auth.registerAndLogin("maria@example.com", "Maria");
    MvcTestResult created = send("POST", ivan, "/api/groups", "{\"name\": \"Sunday Club\"}");
    assertThat(created).hasStatus(201);
    groupId = ((Number) assertThat(created).bodyJson().extractingPath("$.id").actual()).longValue();
    code = (String) assertThat(created).bodyJson().extractingPath("$.inviteCode").actual();
  }

  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void preview_withoutToken_returnsOnlyTheNameAndTheSize() {
    send("POST", maria, "/api/groups/join/" + code, null);

    MvcTestResult response = preview(code);

    assertThat(response).hasStatusOk();
    assertThat(response)
        .bodyJson()
        .extractingPath("$")
        .asMap()
        .containsOnlyKeys("name", "memberCount");
    assertThat(response).bodyJson().extractingPath("$.name").isEqualTo("Sunday Club");
    assertThat(response).bodyJson().extractingPath("$.memberCount").isEqualTo(2);
  }

  @Test
  void preview_afterTheCodeWasReplaced_oldCodeIsNotFoundAndNewOneWorks() {
    MvcTestResult replaced = send("POST", ivan, "/api/groups/" + groupId + "/invite-code", null);
    String newCode =
        (String) assertThat(replaced).bodyJson().extractingPath("$.inviteCode").actual();

    assertThat(preview(code)).hasStatus(404);
    assertThat(preview(newCode)).hasStatusOk();
  }

  @Test
  void preview_deletedGroup_isNotFound() {
    assertThat(send("DELETE", ivan, "/api/groups/" + groupId, null)).hasStatus(204);

    assertThat(preview(code)).hasStatus(404);
  }

  @ParameterizedTest
  @ValueSource(strings = {"AAAAAAAAAA", "not-a-code", "AAAAAAAAAAAAAAAAAAAAAAAAA"})
  void preview_unknownOrMalformedCode_returnsNotFound(String badCode) {
    assertThat(preview(badCode)).hasStatus(404);
  }

  private MvcTestResult preview(String inviteCode) {
    return mvc.get().uri("/api/public/groups/{code}", inviteCode).exchange();
  }

  private MvcTestResult send(String method, String token, String uri, String json) {
    MockMvcTester.MockMvcRequestBuilder request =
        mvc.method(HttpMethod.valueOf(method)).uri(uri).header("Authorization", token);
    if (json != null) {
      request.contentType(MediaType.APPLICATION_JSON).content(json);
    }
    return request.exchange();
  }
}
