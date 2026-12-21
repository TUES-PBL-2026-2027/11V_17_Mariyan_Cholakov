package bg.deuce.rating.service;

import bg.deuce.rating.domain.Glicko2RatingEngine;
import bg.deuce.rating.domain.RatingEngine;
import bg.deuce.rating.domain.SinglesMatchRater;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Keeps the domain classes free of Spring: they become beans here. */
@Configuration
public class RatingEngineConfig {

  @Bean
  public RatingEngine ratingEngine() {
    return new Glicko2RatingEngine();
  }

  @Bean
  public SinglesMatchRater singlesMatchRater(RatingEngine engine) {
    return new SinglesMatchRater(engine);
  }
}
