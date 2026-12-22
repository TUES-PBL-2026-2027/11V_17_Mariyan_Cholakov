package bg.deuce.user.service;

import bg.deuce.user.domain.Account;
import bg.deuce.user.domain.GoogleIdentity;
import bg.deuce.user.domain.GoogleTokenVerifier;
import org.springframework.stereotype.Service;

/**
 * Signing in with a Google ID token. Not transactional itself: the call to Google must not hold a
 * database connection while it waits.
 */
@Service
public class GoogleSignInService {

  private final GoogleTokenVerifier verifier;
  private final GoogleAccounts accounts;

  public GoogleSignInService(GoogleTokenVerifier verifier, GoogleAccounts accounts) {
    this.verifier = verifier;
    this.accounts = accounts;
  }

  public Account signIn(String idToken) {
    GoogleIdentity identity = verifier.verify(idToken);
    return accounts.resolve(identity);
  }
}
