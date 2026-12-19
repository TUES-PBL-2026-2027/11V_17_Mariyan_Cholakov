package bg.deuce.user.domain;

import java.math.BigDecimal;

/** What a player fills in on their profile. */
public record ProfileData(BigDecimal ntrp, int birthYear, Long districtId) {}
