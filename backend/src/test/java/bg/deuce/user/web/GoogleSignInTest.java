package bg.deuce.user.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.GoogleFake;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.user.domain.User;
import bg.deuce.user.repository.UserRepository;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.PlainJWT;
import com.nimbusds.jwt.SignedJWT;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class GoogleSignInTest {

  private static final GoogleFake GOOGLE = new GoogleFake();
  private static final String PASSWORD = "correct horse";
  private static final String SUBJECT = "google-subject-1";
  private static final String EMAIL = "ivan@example.com";

  @Autowired private MockMvcTester mvc;
  @Autowired private UserRepository users;

  @Value("${deuce.jwt.secret}")
  private String secret;

  @DynamicPropertySource
  static void google(DynamicPropertyRegistry registry) {
    registry.add("deuce.google.client-id", () -> GoogleFake.CLIENT_ID);
    registry.add("deuce.google.jwk-set-uri", GOOGLE::jwkSetUri);
  }

  @AfterAll
  static void stopGoogle() {
    GOOGLE.close();
  }

  @BeforeEach
  void cleanUsers() {
    users.deleteAll();
  }

  @Test
  void signIn_newUser_createsAccountWhoseTokenWorksOnMe() {
    MvcTestResult response = signIn(validToken(SUBJECT, EMAIL));

    assertThat(response).hasStatusOk();
    MvcTestResult me = getMe("Bearer " + tokenOf(response));
    assertThat(me).hasStatusOk();
    assertThat(me).bodyJson().extractingPath("$.email").isEqualTo(EMAIL);
    assertThat(me).bodyJson().extractingPath("$.displayName").isEqualTo("Ivan Petrov");
    User created = users.findByGoogleSubject(SUBJECT).orElseThrow();
    assertThat(created.getPasswordHash()).isNull();
  }

  @Test
  void signIn_twice_keepsOneUser() {
    signIn(validToken(SUBJECT, EMAIL));
    signIn(validToken(SUBJECT, EMAIL));

    assertThat(users.count()).isEqualTo(1);
  }

  @Test
  void signIn_sameSubjectWithChangedEmail_isTheSameUser() {
    Long first = idOf(signIn(validToken(SUBJECT, EMAIL)));

    MvcTestResult second = signIn(validToken(SUBJECT, "new-address@example.com"));

    assertThat(second).hasStatusOk();
    assertThat(idOf(second)).isEqualTo(first);
    assertThat(users.count()).isEqualTo(1);
    assertThat(users.findById(first).orElseThrow().getEmail()).isEqualTo(EMAIL);
  }

  @Test
  void signIn_emailInOtherLetterCase_linksTheExistingAccount() {
    Long registered = register("ivan@example.com");

    MvcTestResult response = signIn(validToken(SUBJECT, "Ivan@EXAMPLE.com"));

    assertThat(response).hasStatusOk();
    assertThat(idOf(response)).isEqualTo(registered);
    assertThat(users.count()).isEqualTo(1);
    assertThat(users.findById(registered).orElseThrow().getGoogleSubject()).isEqualTo(SUBJECT);
  }

  @Test
  void signIn_linkingAnAccount_stopsItsOldPasswordFromWorking() {
    register(EMAIL);
    assertThat(login(EMAIL)).hasStatusOk();

    signIn(validToken(SUBJECT, EMAIL));

    assertThat(login(EMAIL)).hasStatus(401);
    assertThat(users.findByEmail(EMAIL).orElseThrow().getPasswordHash()).isNull();
    assertThat(signIn(validToken(SUBJECT, EMAIL))).hasStatusOk();
  }

  @ParameterizedTest
  @ValueSource(strings = {"/api/me", "/api/districts"})
  void signIn_linkingAnAccount_refusesTheTokensIssuedBefore(String uri) {
    register(EMAIL);
    String before = "Bearer " + tokenOf(login(EMAIL));
    assertThat(get(uri, before)).hasStatusOk();

    String linking = "Bearer " + tokenOf(signIn(validToken(SUBJECT, EMAIL)));

    assertThat(get(uri, before)).hasStatus(401);
    assertThat(get(uri, linking)).hasStatusOk();
  }

  @Test
  void signIn_alreadyLinkedAccount_keepsTheEarlierTokensWorking() {
    register(EMAIL);
    String first = "Bearer " + tokenOf(signIn(validToken(SUBJECT, EMAIL)));

    signIn(validToken(SUBJECT, EMAIL));

    assertThat(getMe(first)).hasStatusOk();
  }

  @Test
  void signIn_unverifiedEmail_isRefusedAndLinksNothing() {
    register(EMAIL);
    String token = sign(claims(SUBJECT, EMAIL).claim("email_verified", false));

    assertThat(signIn(token)).hasStatus(401);

    User untouched = users.findByEmail(EMAIL).orElseThrow();
    assertThat(untouched.getGoogleSubject()).isNull();
    assertThat(untouched.getPasswordHash()).isNotNull();
  }

  @Test
  void signIn_unverifiedEmailOfNewUser_createsNothing() {
    String token = sign(claims(SUBJECT, EMAIL).claim("email_verified", false));

    assertThat(signIn(token)).hasStatus(401);

    assertThat(users.count()).isZero();
  }

  @Test
  void signIn_unverifiedEmailForKnownSubject_stillSignsIn() {
    signIn(validToken(SUBJECT, EMAIL));
    String token = sign(claims(SUBJECT, EMAIL).claim("email_verified", false));

    assertThat(signIn(token)).hasStatusOk();
  }

  @ParameterizedTest
  @ValueSource(strings = {"https://accounts.google.com", "accounts.google.com"})
  void signIn_eitherIssuerSpelling_isAccepted(String issuer) {
    String token = sign(claims(SUBJECT, EMAIL).issuer(issuer));

    assertThat(signIn(token)).hasStatusOk();
  }

  @Test
  void signIn_audienceListContainingOurClientId_isAccepted() {
    String token =
        sign(claims(SUBJECT, EMAIL).audience(List.of("someone-else", GoogleFake.CLIENT_ID)));

    assertThat(signIn(token)).hasStatusOk();
  }

  @ParameterizedTest(name = "{0}")
  @MethodSource("badTokens")
  void signIn_invalidToken_returnsUnauthorizedAndCreatesNothing(String caseName, String token) {
    MvcTestResult response = signIn(token);

    assertThat(response).hasStatus(401);
    assertThat(response)
        .bodyJson()
        .extractingPath("$.detail")
        .isEqualTo("Invalid Google sign-in token");
    assertThat(users.count()).isZero();
  }

  static Stream<Arguments> badTokens() {
    return Stream.of(
        Arguments.of("wrong audience", sign(claimsFor().audience("another-client"))),
        Arguments.of("empty audience", sign(claimsFor().audience(List.of()))),
        Arguments.of("wrong issuer", sign(claimsFor().issuer("https://evil.example.com"))),
        Arguments.of("no issuer", sign(claimsFor().issuer(null))),
        Arguments.of("expired", sign(claimsFor().expirationTime(hoursAgo(2)))),
        Arguments.of("no email", sign(claimsFor().claim("email", null))),
        Arguments.of("no subject", sign(claimsFor().subject(null))),
        Arguments.of("wrong signature", GOOGLE.signWithOtherKey(claimsFor().build())),
        Arguments.of("unknown key id", GOOGLE.signWithUnknownKeyId(claimsFor().build())),
        Arguments.of("alg none", new PlainJWT(claimsFor().build()).serialize()),
        Arguments.of("garbage", "not.a.jwt"),
        Arguments.of("one word", "garbage"));
  }

  @Test
  void signIn_tokenSignedWithOurOwnHmacSecret_returnsUnauthorized() throws JOSEException {
    SignedJWT jwt =
        new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims(SUBJECT, EMAIL).build());
    jwt.sign(new MACSigner(secret.getBytes(StandardCharsets.UTF_8)));

    assertThat(signIn(jwt.serialize())).hasStatus(401);
  }

  @Test
  void signIn_emailOfAccountLinkedToAnotherSubject_returnsConflict() {
    signIn(validToken(SUBJECT, EMAIL));

    MvcTestResult response = signIn(validToken("google-subject-2", EMAIL));

    assertThat(response).hasStatus(409);
    assertThat(users.findByEmail(EMAIL).orElseThrow().getGoogleSubject()).isEqualTo(SUBJECT);
  }

  @ParameterizedTest
  @ValueSource(strings = {"{\"idToken\": \"\"}", "{\"idToken\": \"   \"}", "{}"})
  void signIn_blankOrMissingIdToken_returnsBadRequest(String body) {
    MvcTestResult response =
        mvc.post()
            .uri("/api/auth/google")
            .contentType(MediaType.APPLICATION_JSON)
            .content(body)
            .exchange();

    assertThat(response).hasStatus(400);
  }

  @Test
  void signIn_overlongIdToken_returnsBadRequest() {
    assertThat(signIn("a".repeat(8_193))).hasStatus(400);
  }

  @Test
  void me_googleIdTokenAsBearer_returnsUnauthorized() {
    String idToken = validToken(SUBJECT, EMAIL);
    signIn(idToken);

    assertThat(getMe("Bearer " + idToken)).hasStatus(401);
  }

  @Test
  void signIn_withoutName_usesTheEmailBeforeTheAt() {
    String token = sign(claims(SUBJECT, EMAIL).claim("name", null));

    Long id = idOf(signIn(token));

    assertThat(users.findById(id).orElseThrow().getDisplayName()).isEqualTo("ivan");
  }

  @Test
  void signIn_veryLongName_isCutToTheLimit() {
    String token = sign(claims(SUBJECT, EMAIL).claim("name", "я".repeat(200)));

    Long id = idOf(signIn(token));

    assertThat(users.findById(id).orElseThrow().getDisplayName())
        .hasSize(User.DISPLAY_NAME_MAX_LENGTH);
  }

  private static JWTClaimsSet.Builder claimsFor() {
    return GOOGLE.claims(SUBJECT, EMAIL);
  }

  private static JWTClaimsSet.Builder claims(String subject, String email) {
    return GOOGLE.claims(subject, email);
  }

  private static String sign(JWTClaimsSet.Builder claims) {
    return GOOGLE.sign(claims.build());
  }

  private static String validToken(String subject, String email) {
    return sign(claims(subject, email));
  }

  private static Date hoursAgo(int hours) {
    return Date.from(Instant.now().minus(Duration.ofHours(hours)));
  }

  private Long register(String email) {
    MvcTestResult response =
        post(
            "/api/auth/register",
            """
            {"email": "%s", "password": "%s", "displayName": "Ivan"}
            """
                .formatted(email, PASSWORD));
    return ((Number) assertThat(response).bodyJson().extractingPath("$.id").actual()).longValue();
  }

  private MvcTestResult login(String email) {
    return post(
        "/api/auth/login",
        """
        {"email": "%s", "password": "%s"}
        """
            .formatted(email, PASSWORD));
  }

  private MvcTestResult signIn(String idToken) {
    return post("/api/auth/google", "{\"idToken\": \"%s\"}".formatted(idToken));
  }

  private MvcTestResult post(String uri, String json) {
    return mvc.post().uri(uri).contentType(MediaType.APPLICATION_JSON).content(json).exchange();
  }

  private MvcTestResult getMe(String authorization) {
    return get("/api/me", authorization);
  }

  private MvcTestResult get(String uri, String authorization) {
    return mvc.get().uri(uri).header("Authorization", authorization).exchange();
  }

  private String tokenOf(MvcTestResult response) {
    return (String) assertThat(response).bodyJson().extractingPath("$.token").actual();
  }

  /** The id of the account a successful sign-in gave a token to. */
  private Long idOf(MvcTestResult response) {
    assertThat(response).hasStatusOk();
    MvcTestResult me = getMe("Bearer " + tokenOf(response));
    return ((Number) assertThat(me).bodyJson().extractingPath("$.id").actual()).longValue();
  }
}
