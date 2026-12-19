package bg.deuce.user.web;

import bg.deuce.user.domain.PlayerProfile;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

// The NTRP rule (range and half steps) is checked in the rating domain, not repeated here.
public record ProfileRequest(
    @NotNull BigDecimal ntrp,
    @NotNull @Min(PlayerProfile.MIN_BIRTH_YEAR) @Max(PlayerProfile.MAX_BIRTH_YEAR)
        Integer birthYear,
    @NotNull Long districtId) {}
