package bg.deuce.common;

import static java.lang.annotation.ElementType.FIELD;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import java.lang.annotation.Documented;
import java.lang.annotation.Retention;
import java.lang.annotation.Target;

/** Limits a text by its length in UTF-8 bytes, not in characters. Null is valid. */
@Documented
@Constraint(validatedBy = MaxBytesValidator.class)
@Target(FIELD)
@Retention(RUNTIME)
public @interface MaxBytes {

  int value();

  String message() default "must be at most {value} bytes long";

  Class<?>[] groups() default {};

  Class<? extends Payload>[] payload() default {};
}
