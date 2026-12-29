package bg.deuce.user.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GoogleSignInRequest(
    @NotBlank @Size(max = GoogleSignInRequest.MAX_ID_TOKEN_LENGTH) String idToken) {

  // A Google ID token is one or two thousand characters long.
  static final int MAX_ID_TOKEN_LENGTH = 8_192;
}
