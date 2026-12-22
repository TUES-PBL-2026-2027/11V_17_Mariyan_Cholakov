package bg.deuce.common;

import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.AuthorizeHttpRequestsConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

/**
 * Everything is closed except the health check, the sign-up and sign-in endpoints and reading what
 * is under /api/public.
 */
@Configuration
public class SecurityConfig {

  @Bean
  public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
  }

  @Bean
  public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
    return http
        // No cookies and no sessions, so there is nothing for CSRF to abuse.
        .csrf(AbstractHttpConfigurer::disable)
        .sessionManagement(
            session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(SecurityConfig::openOnlyWhatIsPublic)
        // Reads "Authorization: Bearer <token>" and checks it with the JwtDecoder bean. A bad or
        // expired token gets 401 from the resource server's own entry point.
        .oauth2ResourceServer(resource -> resource.jwt(Customizer.withDefaults()))
        // Covers requests with no token at all, so a missing token also gives a plain 401.
        .exceptionHandling(errors ->
            errors.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
        .build();
  }

  private static void openOnlyWhatIsPublic(
      AuthorizeHttpRequestsConfigurer<HttpSecurity>.AuthorizationManagerRequestMatcherRegistry
          requests) {
    requests
        // The error page of a request that was already let in or refused. Closed, it would turn
        // every such error into a 401 and look like a wrong password.
        .dispatcherTypeMatchers(DispatcherType.ERROR)
        .permitAll()
        .requestMatchers("/actuator/health/**", "/api/auth/**")
        .permitAll()
        .requestMatchers(HttpMethod.GET, "/api/public/**")
        .permitAll()
        .anyRequest()
        .authenticated();
  }
}
