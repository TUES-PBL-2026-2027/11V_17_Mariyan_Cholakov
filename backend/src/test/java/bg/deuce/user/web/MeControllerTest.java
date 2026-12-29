package bg.deuce.user.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.user.domain.User;
import bg.deuce.user.repository.UserRepository;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class MeControllerTest {

  private static final String PASSWORD = "correct horse";

  @Autowired private MockMvcTester mvc;
  @Autowired private UserRepository users;

  @Value("${deuce.jwt.secret}")
  private String secret;

  @BeforeEach
  void cleanUsers() {
    users.deleteAll();
  }

  @Test
  void me_afterRegisterAndLogin_returnsSameUser() {
    MvcTestResult registered = register("ivan@example.com", "Ivan");
    String token = loginToken("ivan@example.com");

    MvcTestResult response = getMe("Bearer " + token);

    assertThat(response).hasStatusOk();
    assertThat(response).bodyJson().extractingPath("$.email").isEqualTo("ivan@example.com");
    assertThat(response).bodyJson().extractingPath("$.displayName").isEqualTo("Ivan");
    assertThat(response).bodyJson().extractingPath("$.id").isEqualTo(idOf(registered).intValue());
    assertThat(response).bodyJson().doesNotHavePath("$.passwordHash");
  }

  @Test
  void me_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri("/api/me").exchange()).hasStatus(401);
  }

  @Test
  void me_garbageToken_returnsUnauthorized() {
    assertThat(getMe("Bearer not.a.jwt")).hasStatus(401);
    assertThat(getMe("Bearer ")).hasStatus(401);
  }

  @Test
  void me_tokenSignedWithOtherSecret_returnsUnauthorized() {
    Long id = idOf(register("ivan@example.com", "Ivan"));
    String forged = tokenFor(id, "another-secret-that-is-long-enough!!", Duration.ofHours(1));

    assertThat(getMe("Bearer " + forged)).hasStatus(401);
  }

  @Test
  void me_tamperedToken_returnsUnauthorized() {
    register("ivan@example.com", "Ivan");
    String token = loginToken("ivan@example.com");
    // Changing the first signature character changes the signature, so verification must fail.
    int signatureStart = token.lastIndexOf('.') + 1;
    char first = token.charAt(signatureStart);
    String tampered =
        token.substring(0, signatureStart)
            + (first == 'A' ? 'B' : 'A')
            + token.substring(signatureStart + 1);

    assertThat(getMe("Bearer " + tampered)).hasStatus(401);
  }

  @Test
  void me_expiredToken_returnsUnauthorized() {
    Long id = idOf(register("ivan@example.com", "Ivan"));
    // Expired well beyond the decoder's small allowed clock skew.
    String expired = tokenFor(id, secret, Duration.ofHours(-2));

    assertThat(getMe("Bearer " + expired)).hasStatus(401);
  }

  @Test
  void me_signedTokenWithoutAVersion_returnsUnauthorized() {
    Long id = idOf(register("ivan@example.com", "Ivan"));
    String unversioned = signed(claims(String.valueOf(id), Duration.ofHours(1)).build(), secret);

    assertThat(getMe("Bearer " + unversioned)).hasStatus(401);
  }

  @Test
  void me_validTokenForDeletedUser_returnsUnauthorized() {
    Long id = idOf(register("ivan@example.com", "Ivan"));
    String token = loginToken("ivan@example.com");
    users.deleteById(id);

    assertThat(getMe("Bearer " + token)).hasStatus(401);
  }

  @Test
  void me_validTokenWithNonNumericSubject_returnsUnauthorized() {
    String token = tokenForSubject("not-a-number", secret, Duration.ofHours(1));

    assertThat(getMe("Bearer " + token)).hasStatus(401);
  }

  @Test
  void rename_validName_isStrippedAndShownByMe() {
    register("ivan@example.com", "Ivan");
    String token = "Bearer " + loginToken("ivan@example.com");

    MvcTestResult renamed = patchMe(token, "{\"displayName\": \"  Ivan P.  \"}");

    assertThat(renamed).hasStatusOk();
    assertThat(renamed).bodyJson().extractingPath("$.displayName").isEqualTo("Ivan P.");
    assertThat(getMe(token)).bodyJson().extractingPath("$.displayName").isEqualTo("Ivan P.");
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "   ", "\\u2003", "\\u200b", "{}"})
  void rename_blankOrMissingName_returnsBadRequest(String name) {
    register("ivan@example.com", "Ivan");
    String token = "Bearer " + loginToken("ivan@example.com");
    String body = name.equals("{}") ? name : "{\"displayName\": \"%s\"}".formatted(name);

    assertThat(patchMe(token, body)).hasStatus(400);
  }

  @Test
  void rename_nameLongerThanTheLimit_returnsBadRequest() {
    register("ivan@example.com", "Ivan");
    String token = "Bearer " + loginToken("ivan@example.com");
    String tooLong = "x".repeat(User.DISPLAY_NAME_MAX_LENGTH + 1);

    assertThat(patchMe(token, "{\"displayName\": \"%s\"}".formatted(tooLong))).hasStatus(400);
    assertThat(getMe(token)).bodyJson().extractingPath("$.displayName").isEqualTo("Ivan");
  }

  @Test
  void rename_withoutToken_returnsUnauthorized() {
    assertThat(
            mvc.patch()
                .uri("/api/me")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\": \"Ivan\"}")
                .exchange())
        .hasStatus(401);
  }

  private MvcTestResult patchMe(String authorization, String json) {
    return mvc.patch()
        .uri("/api/me")
        .header("Authorization", authorization)
        .contentType(MediaType.APPLICATION_JSON)
        .content(json)
        .exchange();
  }

  private MvcTestResult getMe(String authorization) {
    return mvc.get().uri("/api/me").header("Authorization", authorization).exchange();
  }

  private MvcTestResult register(String email, String displayName) {
    return post(
        "/api/auth/register",
        """
        {"email": "%s", "password": "%s", "displayName": "%s"}
        """
            .formatted(email, PASSWORD, displayName));
  }

  private String loginToken(String email) {
    MvcTestResult response =
        post(
            "/api/auth/login",
            """
            {"email": "%s", "password": "%s"}
            """
                .formatted(email, PASSWORD));
    return (String) assertThat(response).bodyJson().extractingPath("$.token").actual();
  }

  private static Long idOf(MvcTestResult registered) {
    return ((Number) assertThat(registered).bodyJson().extractingPath("$.id").actual()).longValue();
  }

  private MvcTestResult post(String uri, String json) {
    return mvc.post().uri(uri).contentType(MediaType.APPLICATION_JSON).content(json).exchange();
  }

  private static String tokenFor(Long userId, String signingSecret, Duration validFor) {
    return tokenForSubject(String.valueOf(userId), signingSecret, validFor);
  }

  /** Builds a token like TokenService does, but with a chosen secret and expiry. */
  private static String tokenForSubject(String subject, String signingSecret, Duration validFor) {
    // Version 0 is what a new account has, so only what a test changes can refuse the token.
    return signed(claims(subject, validFor).claim("ver", 0).build(), signingSecret);
  }

  private static JwtClaimsSet.Builder claims(String subject, Duration validFor) {
    Instant expiresAt = Instant.now().plus(validFor);
    return JwtClaimsSet.builder()
        .subject(subject)
        .issuedAt(expiresAt.minus(Duration.ofHours(24)))
        .expiresAt(expiresAt);
  }

  private static String signed(JwtClaimsSet claims, String signingSecret) {
    var key = new SecretKeySpec(signingSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    var encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
    JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
    return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
  }
}
