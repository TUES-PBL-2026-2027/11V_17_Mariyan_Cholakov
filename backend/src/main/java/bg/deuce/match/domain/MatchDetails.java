package bg.deuce.match.domain;

import java.time.Instant;
import java.util.List;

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

  /** The dispute is null when there is none. */
  public static MatchDetails of(Match match, Dispute dispute, MatchViewer viewer) {
    return new MatchDetails(
        match.getId(),
        match.getSource(),
        match.getFormat(),
        match.getStatus(),
        match.getPlayedAt(),
        match.getGroupId(),
        match.getGamePostId(),
        match.getEnteredBy(),
        named(match.side1(), viewer),
        named(match.side2(), viewer),
        match.score().sets().stream().map(SetScore::of).toList(),
        match.getWinnerSide(),
        match.getConfirmDeadline(),
        match.getConfirmedAt(),
        match.canAnswer(viewer.userId()),
        dispute == null ? null : DisputeDetails.of(dispute));
  }

  private static List<SidePlayer> named(List<Long> userIds, MatchViewer viewer) {
    return userIds.stream().map(id -> new SidePlayer(id, viewer.nameOf(id))).toList();
  }
}
