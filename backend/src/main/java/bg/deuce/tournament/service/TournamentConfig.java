package bg.deuce.tournament.service;

import bg.deuce.tournament.domain.MatchScheduler;
import bg.deuce.tournament.domain.RoundRobin;
import bg.deuce.tournament.domain.SingleElimination;
import bg.deuce.tournament.domain.TournamentFormat;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Keeps the domain classes free of Spring: they become beans here. */
@Configuration
public class TournamentConfig {

  @Bean
  public TournamentFormat singleElimination() {
    return new SingleElimination();
  }

  @Bean
  public TournamentFormat roundRobin() {
    return new RoundRobin();
  }

  @Bean
  public MatchScheduler matchScheduler() {
    return new MatchScheduler();
  }
}
