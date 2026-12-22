package bg.deuce.notification.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.common.Paging;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

class NotificationControllerTest extends NotificationTestBase {

  private static final long UNKNOWN_ID = 999_999L;

  @Test
  void endpoints_withoutToken_returnUnauthorized() {
    assertThat(mvc.get().uri("/api/notifications").exchange()).hasStatus(401);
    assertThat(mvc.post().uri("/api/notifications/1/read").exchange()).hasStatus(401);
    assertThat(mvc.post().uri("/api/notifications/read-all").exchange()).hasStatus(401);
  }

  @Test
  void list_returnsTheNewestFirstWithTheUnreadCountOfTheCallerOnly() {
    long oldest = insert(ivan, "PLAYER_JOINED", Duration.ofHours(3), true);
    long middle = insert(ivan, "SCORE_TO_CONFIRM", Duration.ofHours(2), false);
    long newest = insert(ivan, "MATCH_VOIDED", Duration.ofHours(1), false);
    insert(maria, "MATCH_VOIDED", Duration.ofHours(1), false);

    MvcTestResult response = list(ivan, "");

    assertThat(response).hasStatusOk();
    assertThat(response)
        .bodyJson()
        .extractingPath("$.items[*].id")
        .isEqualTo(List.of((int) newest, (int) middle, (int) oldest));
    assertThat(response).bodyJson().extractingPath("$.items[0].kind").isEqualTo("MATCH_VOIDED");
    assertThat(response).bodyJson().extractingPath("$.items[0].payload.matchId").isEqualTo(7);
    assertThat(response).bodyJson().extractingPath("$.items[0].readAt").isNull();
    assertThat(response).bodyJson().extractingPath("$.items[2].readAt").isNotNull();
    assertThat(response).bodyJson().extractingPath("$.unreadCount").isEqualTo(2);
  }

  @Test
  void list_noNotifications_isEmptyWithZeroUnread() {
    MvcTestResult response = list(ivan, "");

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.items").isEqualTo(List.of());
    assertThat(response).bodyJson().extractingPath("$.unreadCount").isEqualTo(0);
    assertThat(response).bodyJson().extractingPath("$.hasNext").isEqualTo(false);
  }

  @Test
  void list_pages_keepTheUnreadCountOfEverythingNotOfThePage() {
    insert(ivan, "PLAYER_JOINED", Duration.ofHours(3), false);
    insert(ivan, "PLAYER_JOINED", Duration.ofHours(2), false);
    insert(ivan, "PLAYER_JOINED", Duration.ofHours(1), false);

    MvcTestResult first = list(ivan, "?page=0&size=2");
    MvcTestResult second = list(ivan, "?page=1&size=2");

    assertThat(first).bodyJson().extractingPath("$.items.length()").isEqualTo(2);
    assertThat(first).bodyJson().extractingPath("$.hasNext").isEqualTo(true);
    assertThat(second).bodyJson().extractingPath("$.items.length()").isEqualTo(1);
    assertThat(second).bodyJson().extractingPath("$.hasNext").isEqualTo(false);
    assertThat(second).bodyJson().extractingPath("$.unreadCount").isEqualTo(3);
  }

  @ParameterizedTest
  @ValueSource(strings = {"?page=-1", "?page=2147483647", "?size=0", "?size=51", "?size=abc"})
  void list_pagingOutOfBounds_returnsBadRequest(String query) {
    assertThat(list(ivan, query)).hasStatus(400);
  }

  @Test
  void list_pageThatIsNotANumber_saysWhichFieldIsWrong() {
    MvcTestResult response = list(ivan, "?page=abc");

    assertThat(response).hasStatus(400);
    assertThat(response).bodyJson().extractingPath("$.errors[0].field").isEqualTo("page");
    assertThat(response).bodyJson().extractingPath("$.errors[0].code").isEqualTo("typeMismatch");
    assertThat(response).bodyText().doesNotContain("java.");
  }

  @Test
  void list_lastAllowedPage_isEmptyNotAnError() {
    String query = "?page=" + Paging.MAX_PAGE + "&size=" + Paging.MAX_SIZE;

    assertThat(list(ivan, query)).hasStatusOk();
  }

  @Test
  void markRead_marksItAndReturnsIt() {
    long id = insert(ivan, "MATCH_VOIDED", Duration.ofHours(1), false);

    MvcTestResult response = read(ivan, id);

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.id").isEqualTo((int) id);
    assertThat(response).bodyJson().extractingPath("$.readAt").isNotNull();
    assertThat(readAtOf(id)).isNotNull();
  }

  @Test
  void markRead_again_keepsTheFirstReadTime() {
    long id = insert(ivan, "MATCH_VOIDED", Duration.ofHours(1), false);
    read(ivan, id);
    Timestamp first = readAtOf(id);

    assertThat(read(ivan, id)).hasStatusOk();

    assertThat(readAtOf(id)).isEqualTo(first);
  }

  @Test
  void markRead_someoneElsesOrMissing_returnsNotFoundAndChangesNothing() {
    long theirs = insert(maria, "MATCH_VOIDED", Duration.ofHours(1), false);

    assertThat(read(ivan, theirs)).hasStatus(404);
    assertThat(read(ivan, UNKNOWN_ID)).hasStatus(404);

    assertThat(readAtOf(theirs)).isNull();
  }

  @Test
  void markAllRead_marksOnlyTheCallersRowsAndKeepsEarlierReadTimes() {
    long alreadyRead = insert(ivan, "PLAYER_JOINED", Duration.ofHours(3), true);
    long unread = insert(ivan, "MATCH_VOIDED", Duration.ofHours(1), false);
    long theirs = insert(maria, "MATCH_VOIDED", Duration.ofHours(1), false);
    Timestamp firstRead = readAtOf(alreadyRead);

    MvcTestResult response = fixture.send("POST", ivan, "/api/notifications/read-all", null);

    assertThat(response).hasStatus(204);
    assertThat(readAtOf(unread)).isNotNull();
    assertThat(readAtOf(alreadyRead)).isEqualTo(firstRead);
    assertThat(readAtOf(theirs)).isNull();
    assertThat(list(ivan, "")).bodyJson().extractingPath("$.unreadCount").isEqualTo(0);
    assertThat(list(maria, "")).bodyJson().extractingPath("$.unreadCount").isEqualTo(1);
  }

  private MvcTestResult list(String token, String query) {
    return fixture.send("GET", token, "/api/notifications" + query, null);
  }

  private MvcTestResult read(String token, long id) {
    return fixture.send("POST", token, "/api/notifications/" + id + "/read", null);
  }

  /** Written straight to the table, so the age and read state are exact. */
  private long insert(String token, String kind, Duration age, boolean read) {
    Instant createdAt = Instant.now().minus(age);
    return jdbc.queryForObject(
        """
        INSERT INTO notifications (user_id, kind, payload, read_at, created_at)
        VALUES (?, ?, '{"matchId": 7}'::jsonb, ?, ?) RETURNING id
        """,
        Long.class,
        fixture.userId(token),
        kind,
        read ? Timestamp.from(createdAt) : null,
        Timestamp.from(createdAt));
  }

  private Timestamp readAtOf(long id) {
    return jdbc.queryForObject(
        "SELECT read_at FROM notifications WHERE id = ?", Timestamp.class, id);
  }
}
