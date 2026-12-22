package bg.deuce.common;

import java.util.Comparator;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Turns errors into RFC 9457 problem responses, so every error has the same shape. */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

  @ExceptionHandler(DomainException.class)
  public ProblemDetail handleDomainException(DomainException exception) {
    return ProblemDetail.forStatusAndDetail(exception.status(), exception.getMessage());
  }

  @Override
  protected ResponseEntity<Object> handleMethodArgumentNotValid(
      MethodArgumentNotValidException exception,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    ProblemDetail problem = exception.getBody();
    List<FieldProblem> errors =
        exception.getBindingResult().getFieldErrors().stream()
            .map(ApiExceptionHandler::problemOf)
            .sorted(Comparator.comparing(FieldProblem::field).thenComparing(FieldProblem::code))
            .toList();
    problem.setProperty("errors", errors);
    return handleExceptionInternal(exception, problem, headers, status, request);
  }

  // A value that could not be converted has a message with Java class names and the value in it.
  private static FieldProblem problemOf(FieldError error) {
    String message = error.isBindingFailure() ? "has the wrong type" : error.getDefaultMessage();
    return new FieldProblem(error.getField(), error.getCode(), message);
  }
}
