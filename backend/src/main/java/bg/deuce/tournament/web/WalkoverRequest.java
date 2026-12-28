package bg.deuce.tournament.web;

import jakarta.validation.constraints.NotNull;

public record WalkoverRequest(@NotNull Long winnerId) {}
