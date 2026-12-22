package bg.deuce.player.web;

import bg.deuce.AuthTestSupport;
import bg.deuce.DatabaseCleanup;
import bg.deuce.TestcontainersConfiguration;
import bg.deuce.match.web.ResultFixture;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** Four signed-in players with profiles, and calls for the player endpoints. */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
abstract class PlayerApiTestBase {

  @Autowired MockMvcTester mvc;
  @Autowired JdbcTemplate jdbc;
  ResultFixture fixture;

  String ivan;
  String maria;
  String petar;
  String dana;
  long ivanId;
  long mariaId;
  long petarId;
  long danaId;

  @BeforeEach
  void setUpPlayers() {
    long district = jdbc.queryForObject("SELECT min(id) FROM districts", Long.class);
    tearDownData();
    fixture = new ResultFixture(mvc, jdbc);
    var auth = new AuthTestSupport(mvc);
    ivan = auth.registerPlayer("ivan@example.com", "Ivan", district);
    maria = auth.registerPlayer("maria@example.com", "Maria", district);
    petar = auth.registerPlayer("petar@example.com", "Petar", district);
    dana = auth.registerPlayer("dana@example.com", "Dana", district);
    ivanId = fixture.userId(ivan);
    mariaId = fixture.userId(maria);
    petarId = fixture.userId(petar);
    danaId = fixture.userId(dana);
  }

  @AfterEach
  void tearDownData() {
    new DatabaseCleanup(jdbc).clean();
  }

  MvcTestResult get(String token, String uri) {
    return fixture.send("GET", token, uri, null);
  }
}
