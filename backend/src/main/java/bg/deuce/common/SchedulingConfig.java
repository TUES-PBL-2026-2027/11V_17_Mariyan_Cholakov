package bg.deuce.common;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Turns on {@code @Scheduled} jobs. Tests set {@code deuce.scheduling.enabled=false}. */
@Configuration
@EnableScheduling
@ConditionalOnProperty(
    name = "deuce.scheduling.enabled",
    havingValue = "true",
    matchIfMissing = true)
public class SchedulingConfig {}
