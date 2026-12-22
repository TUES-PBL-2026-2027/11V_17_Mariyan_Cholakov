package bg.deuce.match.service;

import bg.deuce.match.domain.HeadToHead;
import bg.deuce.match.domain.HeadToHeadCounts;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchRules;
import bg.deuce.match.domain.MatchStatus;
import bg.deuce.match.domain.Rivals;
import bg.deuce.match.repository.MatchRepository;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** How one player has done against another in singles. */
@Service
public class HeadToHeadService {

  private final MatchRepository matches;

  public HeadToHeadService(MatchRepository matches) {
    this.matches = matches;
  }

  /**
   * Only the viewer's own matches against the rival, so the viewer may see every one of them. The
   * totals are counted by the database; only the latest few matches are loaded.
   */
  @Transactional(readOnly = true)
  public HeadToHead between(Rivals rivals) {
    List<MatchStatus> counting = MatchStatus.counting();
    HeadToHeadCounts counts = matches.countBetween(rivals, counting);
    List<Match> latest =
        matches.findLatestBetween(
            rivals, counting, PageRequest.ofSize(MatchRules.HEAD_TO_HEAD_RECENT));
    return HeadToHead.of(counts, latest, rivals.viewerId());
  }
}
