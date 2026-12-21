package bg.deuce.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.Serial;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.json.AbstractJsonContentAssert;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

class ApiExceptionHandlerTest {

  private final MockMvcTester mvc =
      MockMvcTester.of(
          List.of(new FailingController()),
          builder -> builder.setControllerAdvice(new ApiExceptionHandler()).build());

  @Test
  void domainException_becomesProblemWithItsStatus() {
    AbstractJsonContentAssert<?> response =
        assertThat(mvc.get().uri("/fail")).hasStatus(HttpStatus.CONFLICT).bodyJson();

    response.extractingPath("$.status").isEqualTo(409);
    response.extractingPath("$.detail").isEqualTo("The game is full");
  }

  @RestController
  static class FailingController {

    @GetMapping("/fail")
    void fail() {
      throw new BrokenRuleException();
    }
  }

  private static class BrokenRuleException extends DomainException {

    @Serial private static final long serialVersionUID = 1L;

    BrokenRuleException() {
      super("The game is full", HttpStatus.CONFLICT);
    }
  }
}
