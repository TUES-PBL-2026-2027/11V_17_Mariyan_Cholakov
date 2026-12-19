package bg.deuce.common;

import java.security.SecureRandom;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class CodeConfig {

  // A code in an invite or share link is all a stranger needs, so it must be unguessable.
  @Bean
  public InviteCodeGenerator inviteCodeGenerator() {
    return new InviteCodeGenerator(new SecureRandom());
  }
}
