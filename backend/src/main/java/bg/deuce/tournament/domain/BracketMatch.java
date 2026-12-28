package bg.deuce.tournament.domain;

import bg.deuce.match.domain.MatchStatus;
import bg.deuce.match.domain.SetScore;
import java.time.Instant;
import java.util.List;

/**
 * A drawn match as one viewer sees it. A player is null until known, {@code matchId} and {@code
 * matchStatus} until a score is entered; the sets are from {@code player1}'s side.
 */
public record BracketMatch(
    Long id,
    int round,
    int position,
    BracketPlayer player1,
    BracketPlayer player2,
    List<Long> feeders,
    String courtLabel,
    Instant startsAt,
    Instant endsAt,
    Long matchId,
    MatchStatus matchStatus,
    List<SetScore> sets,
    Long winnerId,
    boolean walkover,
    boolean live,
    boolean canEnterResult,
    boolean canConfirm,
    boolean canGiveWalkover,
    boolean canMove,
    boolean canOpenScore) {}
