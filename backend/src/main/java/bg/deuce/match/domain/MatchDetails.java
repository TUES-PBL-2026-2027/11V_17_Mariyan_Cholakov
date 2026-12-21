package bg.deuce.match.domain;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

/**
 * A match as one viewer sees it: both sides with names, the sets, what the viewer may do and the
 * dispute about it, if there is one.
 */
public record MatchDetails(
    Long id,
    MatchSource source,
    MatchFormat format,
    MatchStatus status,
    Instant playedAt,
    Long groupId,
    Long gamePostId,
    Long enteredBy,
    List<SidePlayer> side1,
    List<SidePlayer> side2,
    List<SetScore> sets,
    Integer winnerSide,
    Instant confirmDeadline,
    Instant confirmedAt,
    boolean canAnswer,
    DisputeDetails dispute) {

  private static final int FIRST_SIDE = 1;
  private static final int SECOND_SIDE = 2;

  /**
   * The names map holds the display name of every player of the match; the dispute is null when
   * there is none.
   */
  public static MatchDetails of(
      Match match, Map<Long, String> names, Long viewerId, Dispute dispute) {
    var waiting = match.getStatus() == MatchStatus.AWAITING_CONFIRMATION;
    return new MatchDetails(
        match.getId(),
        match.getSource(),
        match.getFormat(),
        match.getStatus(),
        match.getPlayedAt(),
        match.getGroupId(),
        match.getGamePostId(),
        match.getEnteredBy(),
        playersOn(match, FIRST_SIDE, names),
        playersOn(match, SECOND_SIDE, names),
        match.score().sets().stream().map(SetScore::of).toList(),
        match.getWinnerSide(),
        match.getConfirmDeadline(),
        match.getConfirmedAt(),
        waiting && match.canAnswer(viewerId),
        dispute == null ? null : DisputeDetails.of(dispute));
  }

  private static List<SidePlayer> playersOn(Match match, int side, Map<Long, String> names) {
    return match.getPlayers().stream()
        .filter(player -> player.side() == side)
        .map(player -> new SidePlayer(player.userId(), names.get(player.userId())))
        .sorted(Comparator.comparing(SidePlayer::userId))
        .toList();
  }
}
