package bg.deuce.user.domain;

/** Checks a Google ID token and says who it was issued to. */
public interface GoogleTokenVerifier {

  /**
   * @throws InvalidGoogleTokenException when the token is not a valid ID token for this app
   * @throws GoogleSignInUnavailableException when Google sign-in is off or Google cannot be reached
   */
  GoogleIdentity verify(String idToken);
}
