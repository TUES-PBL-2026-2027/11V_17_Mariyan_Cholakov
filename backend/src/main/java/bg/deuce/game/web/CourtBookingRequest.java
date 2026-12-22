package bg.deuce.game.web;

import jakarta.validation.constraints.NotNull;

/** Whether the author has a court booked; a missing value is refused, not read as false. */
public record CourtBookingRequest(@NotNull Boolean booked) {}
