package bg.deuce.user.service;

import bg.deuce.common.TokenVersions;
import bg.deuce.user.repository.UserRepository;
import java.util.OptionalInt;
import org.springframework.stereotype.Service;

/** Reads the token version of a user, on every request that carries a token. */
@Service
public class UserTokenVersions implements TokenVersions {

  private final UserRepository users;

  public UserTokenVersions(UserRepository users) {
    this.users = users;
  }

  @Override
  public OptionalInt currentFor(Long userId) {
    return users.findTokenVersion(userId).map(OptionalInt::of).orElse(OptionalInt.empty());
  }
}
