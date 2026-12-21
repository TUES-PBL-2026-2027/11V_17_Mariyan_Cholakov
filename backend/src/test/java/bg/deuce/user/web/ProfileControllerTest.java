package bg.deuce.user.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.rating.domain.Rating;
import bg.deuce.rating.repository.RatingRepository;
import bg.deuce.user.repository.UserRepository;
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
class ProfileControllerTest {

  private static final String EMAIL = "ivan@example.com";
  private static final String PASSWORD = "correct horse";
  private static final String PROFILE_URI = "/api/me/profile";
  private static final long UNKNOWN_DISTRICT_ID = 999_999L;

  @Autowired private MockMvcTester mvc;
  @Autowired private UserRepository users;
  @Autowired private RatingRepository ratings;
  @Autowired private JdbcTemplate jdbc;

  private long districtId;
  private String token;

  @BeforeEach
  void setUp() {
    // The profile and rating rows go with the user (ON DELETE CASCADE).
    users.deleteAll();
    districtId = jdbc.queryForObject("SELECT id FROM districts WHERE name = 'Слатина'", Long.class);
    register();
    token = loginToken();
  }

  @Test
  void put_withoutToken_returnsUnauthorized() {
    MvcTestResult response =
        mvc.put()
            .uri(PROFILE_URI)
            .contentType(MediaType.APPLICATION_JSON)
            .content(body("3.5", 1990, districtId))
            .exchange();

    assertThat(response).hasStatus(401);
  }

  @Test
  void get_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri(PROFILE_URI).exchange()).hasStatus(401);
  }

  @Test
  void put_validProfile_returnsProfileAndSeedsRating() {
    MvcTestResult response = put(body("4.0", 1990, districtId));

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.ntrp").isEqualTo(4.0);
    assertThat(response).bodyJson().extractingPath("$.birthYear").isEqualTo(1990);
    assertThat(response).bodyJson().extractingPath("$.districtId").isEqualTo((int) districtId);
    assertThat(response).bodyJson().extractingPath("$.districtName").isEqualTo("Слатина");
    assertThat(response).bodyJson().extractingPath("$.reliability").isEqualTo(100);
    Rating rating = ratings.findByUserId(currentUserId()).orElseThrow();
    assertThat(rating.getRating()).isEqualByComparingTo("1650");
    assertThat(rating.getDeviation()).isEqualByComparingTo("350");
    assertThat(rating.getVolatility()).isEqualByComparingTo("0.06");
    assertThat(rating.getRatedMatches()).isZero();
    assertThat(rating.getUpdatedAt()).isNotNull();
  }

  @Test
  void put_ntrpAboveRange_returnsBadRequest() {
    assertThat(put(body("5.5", 1990, districtId))).hasStatus(400);
    assertThat(count("player_profiles")).isZero();
  }

  @Test
  void put_ntrpNotOnHalfStep_returnsBadRequest() {
    assertThat(put(body("3.3", 1990, districtId))).hasStatus(400);
    assertThat(count("player_profiles")).isZero();
  }

  @Test
  void put_missingNtrp_returnsBadRequest() {
    assertThat(put("{\"birthYear\": 1990, \"districtId\": " + districtId + "}")).hasStatus(400);
  }

  @Test
  void put_birthYearTooEarly_returnsBadRequest() {
    assertThat(put(body("3.5", 1900, districtId))).hasStatus(400);
  }

  @Test
  void put_birthYearInTheFuture_returnsBadRequest() {
    assertThat(put(body("3.5", 2030, districtId))).hasStatus(400);
  }

  @Test
  void put_unknownDistrict_returnsBadRequestAndStoresNothing() {
    assertThat(put(body("3.5", 1990, UNKNOWN_DISTRICT_ID))).hasStatus(400);
    assertThat(count("player_profiles")).isZero();
    assertThat(count("ratings")).isZero();
  }

  @Test
  void put_twiceWithDifferentNtrp_updatesProfileAndKeepsRating() {
    put(body("3.0", 1990, districtId));
    MvcTestResult second = put(body("5.0", 1991, districtId));

    assertThat(second).hasStatusOk();
    assertThat(count("player_profiles")).isEqualTo(1);
    assertThat(count("ratings")).isEqualTo(1);
    assertThat(ratings.findByUserId(currentUserId()).orElseThrow().getRating())
        .isEqualByComparingTo("1350");
    MvcTestResult shown = get();
    assertThat(shown).bodyJson().extractingPath("$.ntrp").isEqualTo(5.0);
    assertThat(shown).bodyJson().extractingPath("$.birthYear").isEqualTo(1991);
  }

  @Test
  void get_beforePut_returnsNotFound() {
    assertThat(get()).hasStatus(404);
  }

  @Test
  void get_afterPut_returnsProfile() {
    put(body("3.5", 1990, districtId));

    MvcTestResult response = get();

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.districtName").isEqualTo("Слатина");
  }

  @Test
  void deleteUser_removesProfileAndRating() {
    put(body("3.5", 1990, districtId));
    assertThat(count("player_profiles")).isEqualTo(1);
    assertThat(count("ratings")).isEqualTo(1);

    users.deleteAll();

    assertThat(count("player_profiles")).isZero();
    assertThat(count("ratings")).isZero();
  }

  private int count(String table) {
    return jdbc.queryForObject("SELECT count(*) FROM " + table, Integer.class);
  }

  private Long currentUserId() {
    return users.findByEmail(EMAIL).orElseThrow().getId();
  }

  private static String body(String ntrp, int birthYear, long district) {
    return """
    {"ntrp": %s, "birthYear": %d, "districtId": %d}
    """
        .formatted(ntrp, birthYear, district);
  }

  private MvcTestResult put(String json) {
    return mvc.put()
        .uri(PROFILE_URI)
        .header("Authorization", "Bearer " + token)
        .contentType(MediaType.APPLICATION_JSON)
        .content(json)
        .exchange();
  }

  private MvcTestResult get() {
    return mvc.get().uri(PROFILE_URI).header("Authorization", "Bearer " + token).exchange();
  }

  private void register() {
    post(
        "/api/auth/register",
        """
        {"email": "%s", "password": "%s", "displayName": "Ivan"}
        """
            .formatted(EMAIL, PASSWORD));
  }

  private String loginToken() {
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
