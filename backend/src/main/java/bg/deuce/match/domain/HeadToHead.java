package bg.deuce.match.domain;

import java.util.List;

/**
 * How the viewer has done against another player in singles: every match that counts is in the
 * totals, and only the latest ones are listed.
 */
public record HeadToHead(long wins, long losses, List<HeadToHeadMatch> matches) {

  public static HeadToHead of(HeadToHeadCounts counts, List<Match> latest, Long viewerId) {
    return new HeadToHead(
        counts.wins(),
        counts.losses(),
        latest.stream().map(match -> HeadToHeadMatch.of(match, viewerId)).toList());
  }
}
