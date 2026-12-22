package bg.deuce.user.web;

import static org.assertj.core.api.Assertions.assertThat;

import bg.deuce.TestcontainersConfiguration;
import bg.deuce.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class AuthControllerTest {

  @Autowired private MockMvcTester mvc;
  @Autowired private UserRepository users;
  @Autowired private JwtDecoder jwtDecoder;

  @BeforeEach
  void cleanUsers() {
    users.deleteAll();
  }

  @Test
  void register_validRequest_returnsCreatedUserWithoutPassword() {
    MvcTestResult response = register("Ivan@Example.com", "correct horse", "Ivan");

    assertThat(response).hasStatus(201);
    assertThat(response).bodyJson().extractingPath("$.email").isEqualTo("ivan@example.com");
    assertThat(response).bodyJson().doesNotHavePath("$.password");
    assertThat(response).bodyJson().doesNotHavePath("$.passwordHash");
  }

  @Test
  void register_sameEmailInOtherCase_returnsConflict() {
    register("ivan@example.com", "correct horse", "Ivan");

    assertThat(register("IVAN@EXAMPLE.COM", "another pass", "Other")).hasStatus(409);
  }

  @Test
  void register_invalidInput_returnsBadRequest() {
    assertThat(register("not-an-email", "correct horse", "Ivan")).hasStatus(400);
    assertThat(register("a@example.com", "short", "Ivan")).hasStatus(400);
    assertThat(register("a@example.com", "correct horse", " ")).hasStatus(400);
  }

  @Test
  void register_severalBadFields_listsEachWithoutThePassword() {
    MvcTestResult response = register("not-an-email", "s3cr3t!", " ");

    assertThat(response).hasStatus(400);
    assertThat(response)
        .bodyJson()
        .extractingPath("$.errors[*].field")
        .asArray()
        .containsExactly("displayName", "email", "password");
    assertThat(response)
        .bodyJson()
        .extractingPath("$.errors[*].code")
        .asArray()
        .containsExactly("NotBlank", "Email", "Size");
    assertThat(response).bodyText().doesNotContain("s3cr3t!");
  }

  @Test
  void register_passwordOverBcryptByteLimit_returnsBadRequest() {
    // 40 Cyrillic letters are 40 characters but 80 bytes.
    String password = "я".repeat(40);

    MvcTestResult response = register("a@example.com", password, "Ivan");

    assertThat(response).hasStatus(400);
    assertThat(response).bodyJson().extractingPath("$.errors[0].field").isEqualTo("password");
    assertThat(response).bodyJson().extractingPath("$.errors[0].code").isEqualTo("MaxBytes");
  }

  @Test
  void login_correctPassword_returnsValidToken() {
    register("ivan@example.com", "correct horse", "Ivan");

    MvcTestResult response = login("Ivan@Example.com", "correct horse");

    assertThat(response).hasStatusOk();
    String token = (String) assertThat(response).bodyJson().extractingPath("$.token").actual();
    Long userId = users.findByEmail("ivan@example.com").orElseThrow().getId();
    assertThat(jwtDecoder.decode(token).getSubject()).isEqualTo(String.valueOf(userId));
  }

  @Test
  void login_wrongPasswordOrUnknownEmail_returnsUnauthorized() {
    register("ivan@example.com", "correct horse", "Ivan");

    assertThat(login("ivan@example.com", "wrong password")).hasStatus(401);
    assertThat(login("nobody@example.com", "correct horse")).hasStatus(401);
  }

  private MvcTestResult register(String email, String password, String displayName) {
    return post(
        "/api/auth/register",
        """
        {"email": "%s", "password": "%s", "displayName": "%s"}
        """
            .formatted(email, password, displayName));
  }

  private MvcTestResult login(String email, String password) {
    return post(
        "/api/auth/login",
        """
        {"email": "%s", "password": "%s"}
        """
            .formatted(email, password));
  }

  private MvcTestResult post(String uri, String json) {
    return mvc.post().uri(uri).contentType(MediaType.APPLICATION_JSON).content(json).exchange();
  }

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      value = {
        "/api/auth/register | {'email':'a@x.bg','password':'password123','displayName':'a\\u0000b'}",
        "/api/auth/register | {'email':'a\\u0000@x.bg','password':'password123','displayName':'A'}",
        "/api/auth/login | {'email':'a\\u0000@x.bg','password':'password123'}"
      },
      quoteCharacter = '~')
  void textWithNulCharacter_isBadRequest(String uri, String body) {
    MvcTestResult response =
        mvc.post()
            .uri(uri)
            .contentType(MediaType.APPLICATION_JSON)
            .content(body.replace('\'', '"'))
            .exchange();

    assertThat(response).hasStatus(400);
  }
}
