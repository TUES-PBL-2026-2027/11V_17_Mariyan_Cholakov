package bg.deuce.common;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import java.nio.charset.StandardCharsets;

public class MaxBytesValidator implements ConstraintValidator<MaxBytes, String> {

  private int max;

  @Override
  public void initialize(MaxBytes limit) {
    max = limit.value();
  }

  @Override
  public boolean isValid(String text, ConstraintValidatorContext context) {
    return text == null || text.getBytes(StandardCharsets.UTF_8).length <= max;
  }
}
