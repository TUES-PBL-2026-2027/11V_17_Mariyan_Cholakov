package bg.deuce.match.domain;

/** Who enters a result and who played beside them; the partner is null in singles. */
public record EnteringSide(Long callerId, Long partnerId) {}
