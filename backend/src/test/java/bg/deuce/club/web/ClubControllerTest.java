package bg.deuce.club.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.user.repository.UserRepository;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class ClubControllerTest {

  private static final int CLUB_COUNT = 20;
  private static final long UNKNOWN_DISTRICT_ID = 999_999L;
  private static final String EMAIL = "ivan@example.com";
  private static final String PASSWORD = "correct horse";

  @Autowired private MockMvcTester mvc;
  @Autowired private UserRepository users;
  @Autowired private JdbcTemplate jdbc;

  @BeforeEach
  void cleanUsers() {
    users.deleteAll();
  }

  @Test
  void list_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri("/api/clubs").exchange()).hasStatus(401);
  }

  @Test
  void list_noFilter_returnsAllClubsOrderedByName() {
    MvcTestResult response = get("/api/clubs");

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$").asArray().hasSize(CLUB_COUNT);
    assertThat(response).bodyJson().extractingPath("$[*].id").asArray().doesNotContainNull();
    @SuppressWarnings("unchecked")
    List<String> names =
        (List<String>) assertThat(response).bodyJson().extractingPath("$[*].name").actual();
    // The database's collation decides the order (it ignores letter case), so ask it for the
    // expected order instead of guessing with a Java comparator.
    assertThat(names)
        .containsExactlyElementsOf(
            jdbc.queryForList("SELECT name FROM clubs ORDER BY name", String.class));
  }

  @Test
  void list_noFilter_giveNullDistrictIdToClubWithoutDistrict() {
    MvcTestResult response = get("/api/clubs");

    assertThat(response)
        .bodyJson()
        .extractingPath("$[?(@.name == 'ТК Мир и Дружба')].districtId")
        .asArray()
        .containsExactly((Object) null);
  }

  @Test
  void list_noFilter_givesTheWebsiteWhereKnown() {
    MvcTestResult response = get("/api/clubs");

    assertThat(response)
        .bodyJson()
        .extractingPath("$[?(@.name == '15/40')].websiteUrl")
        .asArray()
        .containsExactly("https://tennisclub15-40.com/");
    assertThat(response)
        .bodyJson()
        .extractingPath("$[?(@.name == 'ТК 1882')].websiteUrl")
        .asArray()
        .containsExactly((Object) null);
  }

  @Test
  void list_filterBySlatina_returnsOnlyItsClubs() {
    long slatinaId = districtId("Слатина");

    MvcTestResult response = get("/api/clubs?districtId=" + slatinaId);

    assertThat(response).hasStatusOk();
    assertThat(response)
        .bodyJson()
        .extractingPath("$[*].name")
        .asArray()
        .containsExactly("15/40", "Спорт Олимпик - тенис");
    assertThat(response)
        .bodyJson()
        .extractingPath("$[*].districtId")
        .asArray()
        .containsOnly((int) slatinaId);
  }

  @Test
  void list_unknownDistrictId_returnsEmptyList() {
    MvcTestResult response = get("/api/clubs?districtId=" + UNKNOWN_DISTRICT_ID);

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$").asArray().isEmpty();
  }

  @Test
  void list_nonNumericDistrictId_returnsBadRequest() {
    assertThat(get("/api/clubs?districtId=abc")).hasStatus(400);
  }

  private long districtId(String name) {
    return jdbc.queryForObject("SELECT id FROM districts WHERE name = ?", Long.class, name);
  }

  private MvcTestResult get(String uri) {
    return mvc.get().uri(uri).header("Authorization", "Bearer " + registerAndLogin()).exchange();
  }

  private String registerAndLogin() {
    post(
        "/api/auth/register",
        """
        {"email": "%s", "password": "%s", "displayName": "Ivan"}
        """
            .formatted(EMAIL, PASSWORD));
    MvcTestResult login =
        post(
            "/api/auth/login",
            """
            {"email": "%s", "password": "%s"}
            """
                .formatted(EMAIL, PASSWORD));
    return (String) assertThat(login).bodyJson().extractingPath("$.token").actual();
  }

  private MvcTestResult post(String uri, String json) {
    return mvc.post().uri(uri).contentType(MediaType.APPLICATION_JSON).content(json).exchange();
  }
}
