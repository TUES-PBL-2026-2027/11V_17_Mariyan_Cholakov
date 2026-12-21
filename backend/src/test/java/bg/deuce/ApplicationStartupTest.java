package bg.deuce;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class ApplicationStartupTest {

  @Autowired private MockMvcTester mvc;

  @Autowired private JdbcTemplate jdbc;

  @Test
  void health_withoutToken_reportsUp() {
    assertThat(mvc.get().uri("/actuator/health"))
        .hasStatusOk()
        .bodyJson()
        .extractingPath("$.status")
        .isEqualTo("UP");
  }

  @Test
  void anyOtherPath_withoutToken_returnsUnauthorized() {
    assertThat(mvc.get().uri("/api/me")).hasStatus(401);
  }

  @Test
  void migrations_onEmptyDatabase_installExtensions() {
    List<String> extensions = jdbc.queryForList("SELECT extname FROM pg_extension", String.class);

    assertThat(extensions).contains("postgis", "btree_gist", "citext");
  }
}
