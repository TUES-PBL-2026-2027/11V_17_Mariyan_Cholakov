package bg.deuce.group.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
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
class GroupAdminControllerTest {

  private static final long UNKNOWN_ID = 999_999L;

  @Autowired private MockMvcTester mvc;
  @Autowired private JdbcTemplate jdbc;

  private String ivan;
  private String maria;
  private String petar;
  private long ivanId;
  private long mariaId;
  private long petarId;
  private int groupId;

  @BeforeEach
  void setUp() {
    new DatabaseCleanup(jdbc).clean();
    var auth = new AuthTestSupport(mvc);
    ivan = auth.registerAndLogin("ivan@example.com", "Ivan");
    maria = auth.registerAndLogin("maria@example.com", "Maria");
    petar = auth.registerAndLogin("petar@example.com", "Petar");
    ivanId = userId("ivan@example.com");
    mariaId = userId("maria@example.com");
    petarId = userId("petar@example.com");
    // Ivan creates the group (ADMIN); Maria and Petar join as MEMBER.
    MvcTestResult created = createGroup(ivan);
    groupId = (Integer) assertThat(created).bodyJson().extractingPath("$.id").actual();
    String code = (String) assertThat(created).bodyJson().extractingPath("$.inviteCode").actual();
    send("POST", maria, "/api/groups/join/" + code, null);
    send("POST", petar, "/api/groups/join/" + code, null);
  }

  @AfterEach
  void cleanUp() {
    new DatabaseCleanup(jdbc).clean();
  }

  @Test
  void changeRole_withoutToken_returnsUnauthorized() {
    MvcTestResult response =
        mvc.patch()
            .uri(memberUri(mariaId))
            .contentType(MediaType.APPLICATION_JSON)
            .content(roleBody("ADMIN"))
            .exchange();

    assertThat(response).hasStatus(401);
  }

  @Test
  void removeMember_withoutToken_returnsUnauthorized() {
    assertThat(mvc.delete().uri(memberUri(mariaId)).exchange()).hasStatus(401);
  }

  @Test
  void changeRole_adminPromotesMember_returnsUpdatedMember() {
    MvcTestResult response = changeRole(ivan, mariaId, "ADMIN");

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.userId").isEqualTo((int) mariaId);
    assertThat(response).bodyJson().extractingPath("$.displayName").isEqualTo("Maria");
    assertThat(response).bodyJson().extractingPath("$.role").isEqualTo("ADMIN");
  }

  @Test
  void changeRole_sameRoleAgain_isHarmless() {
    assertThat(changeRole(ivan, mariaId, "MEMBER")).hasStatusOk();
    assertThat(changeRole(ivan, ivanId, "ADMIN")).hasStatusOk();
  }

  @Test
  void changeRole_plainMember_returnsForbidden() {
    assertThat(changeRole(maria, petarId, "ADMIN")).hasStatus(403);
    assertThat(role(petarId)).isEqualTo("MEMBER");
  }

  @Test
  void changeRole_nonMemberCaller_returnsNotFound() {
    String stranger = new AuthTestSupport(mvc).registerAndLogin("stranger@example.com", "Stranger");

    assertThat(changeRole(stranger, mariaId, "ADMIN")).hasStatus(404);
  }

  @Test
  void changeRole_unknownGroup_returnsNotFound() {
    MvcTestResult response =
        send("PATCH", ivan, "/api/groups/" + UNKNOWN_ID + "/members/" + mariaId, roleBody("ADMIN"));

    assertThat(response).hasStatus(404);
  }

  @Test
  void changeRole_targetNotInGroup_returnsNotFound() {
    assertThat(changeRole(ivan, UNKNOWN_ID, "ADMIN")).hasStatus(404);
  }

  @Test
  void changeRole_invalidRoleValue_returnsBadRequest() {
    assertThat(changeRole(ivan, mariaId, "OWNER")).hasStatus(400);
    assertThat(send("PATCH", ivan, memberUri(mariaId), "{}")).hasStatus(400);
  }

  @Test
  void changeRole_soleAdminDemotesSelf_returnsConflict() {
    assertThat(changeRole(ivan, ivanId, "MEMBER")).hasStatus(409);
    assertThat(role(ivanId)).isEqualTo("ADMIN");
  }

  @Test
  void changeRole_adminDemotesSelfWhileAnotherAdminExists_isAllowed() {
    changeRole(ivan, mariaId, "ADMIN");

    assertThat(changeRole(ivan, ivanId, "MEMBER")).hasStatusOk();
    assertThat(role(ivanId)).isEqualTo("MEMBER");
  }

  @Test
  void changeRole_twoAdminsDemoteThemselvesOneAfterTheOther_secondGetsConflict() {
    changeRole(ivan, mariaId, "ADMIN");

    assertThat(changeRole(ivan, ivanId, "MEMBER")).hasStatusOk();
    assertThat(changeRole(maria, mariaId, "MEMBER")).hasStatus(409);
    assertThat(adminCount()).isEqualTo(1);
  }

  @Test
  void changeRole_twoAdminsDemoteThemselvesAtTheSameTime_exactlyOneSucceeds()
      throws InterruptedException, ExecutionException {
    changeRole(ivan, mariaId, "ADMIN");
    var start = new CountDownLatch(1);
    ExecutorService pool = Executors.newFixedThreadPool(2);
    try {
      List<Future<Integer>> results = new ArrayList<>();
      results.add(pool.submit(() -> demoteSelfWhenReady(start, ivan, ivanId)));
      results.add(pool.submit(() -> demoteSelfWhenReady(start, maria, mariaId)));
      start.countDown();

      List<Integer> statuses = List.of(results.get(0).get(), results.get(1).get());

      // The row lock makes them run one after the other, so whichever goes second sees one admin.
      assertThat(statuses).containsExactlyInAnyOrder(200, 409);
      assertThat(adminCount()).isEqualTo(1);
    } finally {
      pool.shutdownNow();
    }
  }

  @Test
  void removeMember_adminRemovesMember_returnsNoContentAndMemberIsGone() {
    MvcTestResult response = send("DELETE", ivan, memberUri(mariaId), null);

    assertThat(response).hasStatus(204);
    assertThat(send("GET", maria, "/api/groups/" + groupId, null)).hasStatus(404);
    MvcTestResult mine = send("GET", maria, "/api/me/groups", null);
    assertThat(mine).bodyJson().extractingPath("$").asArray().isEmpty();
    MvcTestResult members = send("GET", ivan, "/api/groups/" + groupId + "/members", null);
    assertThat(members).bodyJson().extractingPath("$").asArray().hasSize(2);
  }

  @Test
  void removeMember_plainMemberRemovesSomeoneElse_returnsForbidden() {
    assertThat(send("DELETE", maria, memberUri(petarId), null)).hasStatus(403);
    assertThat(send("DELETE", maria, memberUri(ivanId), null)).hasStatus(403);
    assertThat(memberCount()).isEqualTo(3);
  }

  @Test
  void removeMember_memberLeaves_returnsNoContent() {
    assertThat(send("DELETE", maria, memberUri(mariaId), null)).hasStatus(204);
    assertThat(send("GET", maria, "/api/groups/" + groupId, null)).hasStatus(404);
  }

  @Test
  void removeMember_soleAdminLeaves_returnsConflict() {
    assertThat(send("DELETE", ivan, memberUri(ivanId), null)).hasStatus(409);
    assertThat(memberCount()).isEqualTo(3);
  }

  @Test
  void removeMember_adminRemovesOtherAdminWhileTwoExist_leavesOneAdmin() {
    changeRole(ivan, mariaId, "ADMIN");

    assertThat(send("DELETE", ivan, memberUri(mariaId), null)).hasStatus(204);
    assertThat(adminCount()).isEqualTo(1);
  }

  @Test
  void removeMember_targetNotInGroup_returnsNotFound() {
    assertThat(send("DELETE", ivan, memberUri(UNKNOWN_ID), null)).hasStatus(404);
  }

  @Test
  void removeMember_nonMemberCaller_returnsNotFound() {
    String stranger = new AuthTestSupport(mvc).registerAndLogin("stranger@example.com", "Stranger");

    assertThat(send("DELETE", stranger, memberUri(mariaId), null)).hasStatus(404);
  }

  private int demoteSelfWhenReady(CountDownLatch start, String token, long userId)
      throws InterruptedException {
    start.await();
    return changeRole(token, userId, "MEMBER").getResponse().getStatus();
  }

  private String memberUri(long userId) {
    return "/api/groups/" + groupId + "/members/" + userId;
  }

  private MvcTestResult changeRole(String token, long targetId, String role) {
    return send("PATCH", token, memberUri(targetId), roleBody(role));
  }

  private static String roleBody(String role) {
    return "{\"role\": \"%s\"}".formatted(role);
  }

  private MvcTestResult createGroup(String token) {
    return send("POST", token, "/api/groups", "{\"name\": \"Club\"}");
  }

  private MvcTestResult send(String method, String token, String uri, String json) {
    MockMvcTester.MockMvcRequestBuilder request = mvc.method(HttpMethod.valueOf(method)).uri(uri);
    request.header("Authorization", token);
    if (json != null) {
      request.contentType(MediaType.APPLICATION_JSON).content(json);
    }
    return request.exchange();
  }

  private long userId(String email) {
    return jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
  }

  private String role(long userId) {
    return jdbc.queryForObject(
        "SELECT role FROM group_members WHERE group_id = ? AND user_id = ?",
        String.class,
        groupId,
        userId);
  }

  private int adminCount() {
    return jdbc.queryForObject(
        "SELECT count(*) FROM group_members WHERE group_id = ? AND role = 'ADMIN'",
        Integer.class,
        groupId);
  }

  private int memberCount() {
    return jdbc.queryForObject(
        "SELECT count(*) FROM group_members WHERE group_id = ?", Integer.class, groupId);
  }
}
