package bg.deuce.match.service;

import bg.deuce.group.domain.GroupDeletedEvent;
import bg.deuce.match.domain.Dispute;
import bg.deuce.match.domain.DisputeResolution;
import bg.deuce.match.domain.Match;
import bg.deuce.match.repository.DisputeRepository;
import bg.deuce.match.repository.MatchRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Voids the disputed matches of a deleted group, which has no admin left to settle them. It runs in
 * the deleting transaction. Matches still waiting for confirmation stay as they are.
 */
@Component
public class GroupMatchesVoider {

  private final MatchRepository matches;
  private final DisputeRepository disputes;
  private final MatchEventPublisher eventPublisher;
  private final Clock clock;

  public GroupMatchesVoider(
      MatchRepository matches,
      DisputeRepository disputes,
      MatchEventPublisher eventPublisher,
      Clock clock) {
    this.matches = matches;
    this.disputes = disputes;
    this.eventPublisher = eventPublisher;
    this.clock = clock;
  }

  @EventListener
  public void onGroupDeleted(GroupDeletedEvent event) {
    List<Match> disputed = matches.findDisputedOfGroupForUpdate(event.groupId());
    Map<Long, Dispute> disputeOf =
        disputes.findByMatchIdIn(disputed.stream().map(Match::getId).toList()).stream()
            .collect(Collectors.toMap(Dispute::getMatchId, Function.identity()));
    Instant now = clock.instant();
    disputed.forEach(match -> voidWithDispute(match, disputeOf, now));
  }

  private void voidWithDispute(Match match, Map<Long, Dispute> disputeOf, Instant now) {
    match.voidMatch();
    disputeOf.get(match.getId()).resolve(DisputeResolution.VOIDED, null, now);
    eventPublisher.voided(match);
  }
}
