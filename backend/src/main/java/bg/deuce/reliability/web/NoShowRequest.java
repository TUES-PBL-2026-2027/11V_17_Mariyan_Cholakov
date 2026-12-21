package bg.deuce.reliability.web;

import jakarta.validation.constraints.NotNull;

/** The player who did not turn up. */
public record NoShowRequest(@NotNull Long userId) {}
