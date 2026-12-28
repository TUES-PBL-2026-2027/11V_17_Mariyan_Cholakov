package bg.deuce.match.service;

import bg.deuce.match.domain.GameMatch;
import bg.deuce.match.domain.Match;
import bg.deuce.match.domain.MatchDetails;
import bg.deuce.match.domain.MatchFilter;
import bg.deuce.match.domain.MatchPage;
import bg.deuce.match.repository.MatchRepository;
import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reading matches: one by id, or a player's own list. */
@Service
public class MatchQueryService {

  private final MatchRepository matches;
  private final MatchAccess access;
  private final MatchDetailsAssembler assembler;

  public MatchQueryService(
      MatchRepository matches, MatchAccess access, MatchDetailsAssembler assembler) {
    this.matches = matches;
    this.access = access;
    this.assembler = assembler;
  }

  /** Its players and the members of its group may read it; for anyone else it does not exist. */
  @Transactional(readOnly = true)
  public MatchDetails get(Long userId, Long matchId) {
    return assembler.assemble(access.find(userId, matchId), userId);
  }

  @Transactional(readOnly = true)
  public MatchPage listOf(Long userId, MatchFilter filter) {
    Slice<Match> slice =
        matches.findOfPlayer(
            userId, filter.statuses(), PageRequest.of(filter.page(), filter.size()));
    return new MatchPage(
        assembler.assembleAll(slice.getContent(), userId),
        filter.page(),
        filter.size(),
        slice.hasNext());
  }

  /**
   * How many of the player's matches ended without an agreed score, on either side and in any
   * format. Shown to others: the app cannot know who was right, but someone it keeps happening to
   * shows.
   */
  @Transactional(readOnly = true)
  public int countUnagreed(Long playerId) {
    return Math.toIntExact(matches.countVoidedOfPlayer(playerId));
  }

  /** Whether any result, in whatever state, was entered for the game. */
  @Transactional(readOnly = true)
  public boolean hasResultForGame(Long gameId) {
    return matches.existsByGamePostId(gameId);
  }

  /** The match entered for each of the games that has one, by game id, in one query. */
  @Transactional(readOnly = true)
  public Map<Long, Long> matchIdsOfGames(Collection<Long> gameIds) {
    return matches.findOfGames(gameIds).stream()
        .collect(Collectors.toMap(GameMatch::gamePostId, GameMatch::matchId));
  }
}
