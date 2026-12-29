package bg.deuce.user.web;

import bg.deuce.user.domain.Account;
import bg.deuce.user.domain.TokenHolder;
import bg.deuce.user.service.GoogleSignInService;
import bg.deuce.user.service.TokenService;
import bg.deuce.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

  private final UserService userService;
  private final GoogleSignInService googleSignIn;
  private final TokenService tokenService;

  public AuthController(
      UserService userService, GoogleSignInService googleSignIn, TokenService tokenService) {
    this.userService = userService;
    this.googleSignIn = googleSignIn;
    this.tokenService = tokenService;
  }

  @PostMapping("/register")
  @ResponseStatus(HttpStatus.CREATED)
  public Account register(@Valid @RequestBody RegisterRequest request) {
    return userService.register(request.email(), request.password(), request.displayName());
  }

  @PostMapping("/login")
  public TokenResponse login(@Valid @RequestBody LoginRequest request) {
    TokenHolder holder = userService.authenticate(request.email(), request.password());
    return new TokenResponse(tokenService.issueFor(holder));
  }

  @PostMapping("/google")
  public TokenResponse google(@Valid @RequestBody GoogleSignInRequest request) {
    TokenHolder holder = googleSignIn.signIn(request.idToken());
    return new TokenResponse(tokenService.issueFor(holder));
  }
}
