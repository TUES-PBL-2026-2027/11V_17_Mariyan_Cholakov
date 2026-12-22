package bg.deuce.flow;

import static bg.deuce.flow.FlowResponses.number;
import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.AuthTestSupport;
import bg.deuce.game.domain.GameRules;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** The HTTP API as the flow tests call it, and the sign-up every player starts with. */
final class FlowApi {

  static final String GAMES = "/api/games";

  private static final String LEVEL_MIN = "3.0";
  private static final String LEVEL_MAX = "4.0";
  private static final String AUTHORIZATION = "Authorization";
  private static final Duration POSTED_AHEAD = Duration.ofDays(2);

  private final MockMvcTester mvc;

  FlowApi(MockMvcTester mvc) {
    this.mvc = mvc;
  }

  /** Registers, signs in and fills in the profile, with a home district next to the club. */
  FlowPlayer signUp(String name, Venue venue) {
    String token =
        new AuthTestSupport(mvc).registerAndLogin(name.toLowerCase() + "@example.com", name);
    long id = number(get(token, "/api/me"), "$.id");
    var player = new FlowPlayer(this, token, id);
    player.fillInProfile(venue.districtId());
    return player;
  }

  /** The first club of the public list, read with a throwaway account before anyone has a home. */
  Venue anyVenue() {
    String visitor = new AuthTestSupport(mvc).registerAndLogin("visitor@example.com", "Visitor");
    MvcTestResult clubs = get(visitor, "/api/clubs");
    return new Venue(number(clubs, "$[0].id"), number(clubs, "$[0].districtId"));
  }

  MvcTestResult get(String token, String uri) {
    return expect(HttpStatus.OK, request(HttpMethod.GET, token, uri).exchange());
  }

  MvcTestResult post(String token, String uri) {
    return expect(HttpStatus.OK, request(HttpMethod.POST, token, uri).exchange());
  }

  MvcTestResult post(String token, String uri, String json) {
    return expect(HttpStatus.OK, send(request(HttpMethod.POST, token, uri), json));
  }

  MvcTestResult create(String token, String uri, String json) {
    return expect(HttpStatus.CREATED, send(request(HttpMethod.POST, token, uri), json));
  }

  MvcTestResult put(String token, String uri, String json) {
    return expect(HttpStatus.OK, send(request(HttpMethod.PUT, token, uri), json));
  }

  /** The body of a singles game posted ahead of time, as the API demands; null group: public. */
  String singlesGame(Venue venue, Long groupId) {
    Instant startsAt = Instant.now().plus(POSTED_AHEAD).truncatedTo(ChronoUnit.SECONDS);
    return """
    {"clubId": %d, "format": "SINGLES", "startsAt": "%s", "endsAt": "%s",
     "levelMin": %s, "levelMax": %s, "groupId": %s}
    """
        .formatted(
            venue.clubId(),
            startsAt,
            startsAt.plus(GameRules.MAX_DURATION),
            LEVEL_MIN,
            LEVEL_MAX,
            groupId);
  }

  private MockMvcTester.MockMvcRequestBuilder request(HttpMethod method, String token, String uri) {
    return mvc.method(method).uri(uri).header(AUTHORIZATION, token);
  }

  private MvcTestResult send(MockMvcTester.MockMvcRequestBuilder request, String json) {
    return request.contentType(MediaType.APPLICATION_JSON).content(json).exchange();
  }

  private MvcTestResult expect(HttpStatus status, MvcTestResult result) {
    assertThat(result).hasStatus(status);
    return result;
  }
}
