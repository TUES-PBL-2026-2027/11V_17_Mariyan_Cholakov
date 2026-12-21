package bg.deuce.match.web;

import bg.deuce.match.domain.DisputeResolution;
import jakarta.validation.constraints.NotNull;

/** How a group admin settles a dispute. */
public record ResolveRequest(@NotNull DisputeResolution outcome) {}
