package bg.deuce.group;

import java.security.SecureRandom;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class GroupConfig {

  // Invite codes are the only thing that lets a stranger into a group, so they must be unguessable.
  @Bean
  public InviteCodeGenerator inviteCodeGenerator() {
    return new InviteCodeGenerator(new SecureRandom());
  }
}
