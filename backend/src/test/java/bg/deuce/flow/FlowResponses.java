package bg.deuce.flow;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** Reading values out of the JSON an API call answered with. */
final class FlowResponses {

  private FlowResponses() {}

  static Object value(MvcTestResult result, String path) {
    return assertThat(result).bodyJson().extractingPath(path).actual();
  }

  static String text(MvcTestResult result, String path) {
    return (String) value(result, path);
  }

  static long number(MvcTestResult result, String path) {
    return ((Number) value(result, path)).longValue();
  }

  static double decimal(MvcTestResult result, String path) {
    return ((Number) value(result, path)).doubleValue();
  }

  static List<Object> column(MvcTestResult result, String path) {
    return new ArrayList<Object>((List<?>) value(result, path));
  }

  static List<Long> numbers(MvcTestResult result, String path) {
    return column(result, path).stream().map(value -> ((Number) value).longValue()).toList();
  }
}
