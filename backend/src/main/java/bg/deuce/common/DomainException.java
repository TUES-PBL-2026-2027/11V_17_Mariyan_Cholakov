package bg.deuce.common;

import java.io.Serial;
import org.springframework.http.HttpStatus;

/** A broken business rule. Each subclass says what went wrong and which HTTP status fits it. */
public abstract class DomainException extends RuntimeException {

  @Serial private static final long serialVersionUID = 1L;

  private final HttpStatus status;

  protected DomainException(String message, HttpStatus status) {
    super(message);
    this.status = status;
  }

  protected DomainException(String message, HttpStatus status, Throwable cause) {
    super(message, cause);
    this.status = status;
  }

  public HttpStatus status() {
    return status;
  }
}
