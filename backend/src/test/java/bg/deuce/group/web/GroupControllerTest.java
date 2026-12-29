package bg.deuce.group.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.common.InviteCodeGenerator;
import bg.deuce.group.domain.Group;
import bg.deuce.user.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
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
class GroupControllerTest {

  private static final long UNKNOWN_GROUP_ID = 999_999L;

  @Autowired private MockMvcTester mvc;
  @Autowired private UserRepository users;
  @Autowired private JdbcTemplate jdbc;

  private String ivan;
  private String maria;

  @BeforeEach
  void setUp() {
    cleanUp();
    var auth = new AuthTestSupport(mvc);
    ivan = auth.registerAndLogin("ivan@example.com", "Ivan");
    maria = auth.registerAndLogin("maria@example.com", "Maria");
  }

  // Also after each test: groups.created_by has no cascade, so a leftover group would make other
  // test classes fail when they delete their users. Groups go first; memberships follow either.
  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void everyEndpoint_withoutToken_returnsUnauthorized() {
    assertThat(
            mvc.post()
                .uri("/api/groups")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\": \"A\"}")
                .exchange())
        .hasStatus(401);
    assertThat(mvc.get().uri("/api/groups/1").exchange()).hasStatus(401);
    assertThat(mvc.post().uri("/api/groups/join/ABCDEFGHJK").exchange()).hasStatus(401);
    assertThat(mvc.get().uri("/api/groups/1/members").exchange()).hasStatus(401);
    assertThat(mvc.get().uri("/api/me/groups").exchange()).hasStatus(401);
  }

  @Test
  void create_validRequest_returnsCreatedGroupWithCodeAndCreatorAsAdmin() {
    MvcTestResult response = createGroup(ivan, "  Sunday Club ", "Friendly games");

    assertThat(response).hasStatus(201);
    assertThat(response).bodyJson().extractingPath("$.name").isEqualTo("Sunday Club");
    assertThat(response).bodyJson().extractingPath("$.description").isEqualTo("Friendly games");
    assertThat(response)
        .bodyJson()
        .extractingPath("$.inviteCode")
        .asString()
        .hasSize(InviteCodeGenerator.CODE_LENGTH);
    assertThat(response).bodyJson().extractingPath("$.memberCount").isEqualTo(1);
    assertThat(response).bodyJson().extractingPath("$.myRole").isEqualTo("ADMIN");

    MvcTestResult members = get(ivan, "/api/groups/" + idOf(response) + "/members");
    assertThat(members).hasStatusOk();
    assertThat(members).bodyJson().extractingPath("$").asArray().hasSize(1);
    assertThat(members).bodyJson().extractingPath("$[0].displayName").isEqualTo("Ivan");
    assertThat(members).bodyJson().extractingPath("$[0].role").isEqualTo("ADMIN");
  }

  @Test
  void create_blankName_returnsBadRequest() {
    assertThat(createGroup(ivan, "   ", null)).hasStatus(400);
  }

  @Test
  void create_nameThatDoesNotShow_returnsBadRequest() {
    assertThat(createGroup(ivan, "\\u2003\\u200b", null)).hasStatus(400);
  }

  @Test
  void create_nameLongerThan80_returnsBadRequest() {
    assertThat(createGroup(ivan, "x".repeat(Group.NAME_MAX_LENGTH + 1), null)).hasStatus(400);
  }

  @Test
  void create_descriptionLongerThan300_returnsBadRequest() {
    assertThat(createGroup(ivan, "Club", "x".repeat(Group.DESCRIPTION_MAX_LENGTH + 1)))
        .hasStatus(400);
  }

  @Test
  void create_nameOfExactly80_isAccepted() {
    assertThat(createGroup(ivan, "x".repeat(Group.NAME_MAX_LENGTH), null)).hasStatus(201);
  }

  @Test
  void join_withCode_addsMemberAndCountsTwo() {
    MvcTestResult created = createGroup(ivan, "Club", null);

    MvcTestResult joined = post(maria, "/api/groups/join/" + codeOf(created));

    assertThat(joined).hasStatusOk();
    assertThat(joined).bodyJson().extractingPath("$.memberCount").isEqualTo(2);
    assertThat(joined).bodyJson().extractingPath("$.myRole").isEqualTo("MEMBER");
    MvcTestResult members = get(ivan, "/api/groups/" + idOf(created) + "/members");
    assertThat(members)
        .bodyJson()
        .extractingPath("$[*].displayName")
        .asArray()
        .containsExactly("Ivan", "Maria");
    assertThat(members)
        .bodyJson()
        .extractingPath("$[*].role")
        .asArray()
        .containsExactly("ADMIN", "MEMBER");
    assertThat(members).bodyJson().extractingPath("$[1].joinedAt").isNotNull();
  }

  @Test
  void join_twice_returnsConflict() {
    MvcTestResult created = createGroup(ivan, "Club", null);
    post(maria, "/api/groups/join/" + codeOf(created));

    assertThat(post(maria, "/api/groups/join/" + codeOf(created))).hasStatus(409);
  }

  @Test
  void join_creatorWithOwnCode_returnsConflict() {
    MvcTestResult created = createGroup(ivan, "Club", null);

    assertThat(post(ivan, "/api/groups/join/" + codeOf(created))).hasStatus(409);
  }

  @Test
  void join_unknownCode_returnsNotFound() {
    assertThat(post(maria, "/api/groups/join/ZZZZZZZZZZ")).hasStatus(404);
  }

  @Test
  void get_asMember_returnsGroupWithOwnRole() {
    MvcTestResult created = createGroup(ivan, "Club", "About");
    post(maria, "/api/groups/join/" + codeOf(created));

    MvcTestResult response = get(maria, "/api/groups/" + idOf(created));

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.name").isEqualTo("Club");
    assertThat(response).bodyJson().extractingPath("$.memberCount").isEqualTo(2);
    assertThat(response).bodyJson().extractingPath("$.myRole").isEqualTo("MEMBER");
  }

  @Test
  void get_asNonMember_returnsNotFound() {
    MvcTestResult created = createGroup(ivan, "Club", null);

    assertThat(get(maria, "/api/groups/" + idOf(created))).hasStatus(404);
    assertThat(get(maria, "/api/groups/" + idOf(created) + "/members")).hasStatus(404);
  }

  @Test
  void get_unknownGroup_returnsNotFound() {
    assertThat(get(ivan, "/api/groups/" + UNKNOWN_GROUP_ID)).hasStatus(404);
    assertThat(get(ivan, "/api/groups/" + UNKNOWN_GROUP_ID + "/members")).hasStatus(404);
  }

  @Test
  void myGroups_ofUserInTwoGroups_listsBothByNameWithRoles() {
    createGroup(ivan, "Beta", null);
    MvcTestResult alpha = createGroup(maria, "Alpha", null);
    post(ivan, "/api/groups/join/" + codeOf(alpha));

    MvcTestResult response = get(ivan, "/api/me/groups");

    assertThat(response).hasStatusOk();
    assertThat(response)
        .bodyJson()
        .extractingPath("$[*].name")
        .asArray()
        .containsExactly("Alpha", "Beta");
    assertThat(response)
        .bodyJson()
        .extractingPath("$[*].role")
        .asArray()
        .containsExactly("MEMBER", "ADMIN");
    assertThat(response)
        .bodyJson()
        .extractingPath("$[*].memberCount")
        .asArray()
        .containsExactly(2, 1);
  }

  @Test
  void myGroups_ofUserWithNoGroups_returnsEmptyList() {
    MvcTestResult response = get(ivan, "/api/me/groups");

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$").asArray().isEmpty();
  }

  @Test
  void deleteUser_removesTheirMemberships() {
    MvcTestResult created = createGroup(ivan, "Club", null);
    post(maria, "/api/groups/join/" + codeOf(created));
    assertThat(memberCount()).isEqualTo(2);

    users.delete(users.findByEmail("maria@example.com").orElseThrow());

    assertThat(memberCount()).isEqualTo(1);
  }

  private int memberCount() {
    return jdbc.queryForObject("SELECT count(*) FROM group_members", Integer.class);
  }

  private MvcTestResult createGroup(String token, String name, String description) {
    String descriptionJson = description == null ? "null" : "\"" + description + "\"";
    return mvc.post()
        .uri("/api/groups")
        .header("Authorization", token)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"name\": \"%s\", \"description\": %s}".formatted(name, descriptionJson))
        .exchange();
  }

  private MvcTestResult get(String token, String uri) {
    return mvc.get().uri(uri).header("Authorization", token).exchange();
  }

  private MvcTestResult post(String token, String uri) {
    return mvc.post().uri(uri).header("Authorization", token).exchange();
  }

  private static int idOf(MvcTestResult created) {
    return (Integer) assertThat(created).bodyJson().extractingPath("$.id").actual();
  }

  private static String codeOf(MvcTestResult created) {
    return (String) assertThat(created).bodyJson().extractingPath("$.inviteCode").actual();
  }

  @Test
  void create_nameWithNulCharacter_isBadRequest() {
    MvcTestResult response =
        mvc.post()
            .uri("/api/groups")
            .header("Authorization", ivan)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"name\": \"a\\u0000b\"}")
            .exchange();

    assertThat(response).hasStatus(400);
  }
}
