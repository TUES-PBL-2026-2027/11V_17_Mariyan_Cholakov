package bg.deuce.game.service;

import bg.deuce.game.domain.GamePlayerRow;
import bg.deuce.game.domain.MyGame;
import bg.deuce.game.domain.MyGameList;
import bg.deuce.game.domain.MyGameRow;
import bg.deuce.game.domain.MyGamesFilter;
import bg.deuce.game.domain.MyGamesPeriod;
import bg.deuce.game.domain.PlayerName;
import bg.deuce.game.repository.GameParticipantRepository;
import bg.deuce.game.repository.GamePostRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** A player's own games, upcoming or past. */
@Service
public class MyGamesService {

  private final GamePostRepository games;
  private final GameParticipantRepository participants;
  private final Clock clock;

  public MyGamesService(
      GamePostRepository games, GameParticipantRepository participants, Clock clock) {
    this.games = games;
    this.participants = participants;
    this.clock = clock;
  }

  /** Two queries however long the page: the games, then the players of all of them. */
  @Transactional(readOnly = true)
  public MyGameList listOf(Long userId, MyGamesFilter filter) {
    Slice<MyGameRow> rows = rowsOf(userId, filter);
    Map<Long, List<PlayerName>> players = playersOf(rows.getContent());
    List<MyGame> items =
        rows.getContent().stream()
            .map(row -> MyGame.of(row, userId, players.get(row.id())))
            .toList();
    return new MyGameList(items, filter.page(), filter.size(), rows.hasNext());
  }

  private Slice<MyGameRow> rowsOf(Long userId, MyGamesFilter filter) {
    Instant now = clock.instant();
    PageRequest page = PageRequest.of(filter.page(), filter.size());
    return filter.period() == MyGamesPeriod.UPCOMING
        ? games.findUpcomingOfPlayer(userId, now, page)
        : games.findPastOfPlayer(userId, now, page);
  }

  private Map<Long, List<PlayerName>> playersOf(List<MyGameRow> rows) {
    List<Long> gameIds = rows.stream().map(MyGameRow::id).toList();
    return participants.findPlayersOfGames(gameIds).stream()
        .collect(
            Collectors.groupingBy(
                GamePlayerRow::gameId,
                Collectors.mapping(GamePlayerRow::name, Collectors.toList())));
  }
}
