package bg.deuce.common;

import org.springframework.http.HttpStatus;

/** A broken business rule. Each subclass says what went wrong and which HTTP status fits it. */
public abstract class DomainException extends RuntimeException {

  private final HttpStatus status;

  protected DomainException(String message, HttpStatus status) {
    super(message);
    this.status = status;
  }

  public HttpStatus status() {
    return status;
  }
}
