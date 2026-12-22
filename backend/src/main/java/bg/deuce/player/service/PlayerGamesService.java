package bg.deuce.player.service;

import bg.deuce.game.domain.MyGame;
import bg.deuce.game.domain.MyGameList;
import bg.deuce.game.domain.MyGamesFilter;
import bg.deuce.game.service.MyGamesService;
import bg.deuce.match.service.MatchQueryService;
import bg.deuce.player.domain.MyGameView;
import bg.deuce.player.domain.MyGamesPage;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

/** The caller's games with the match entered for each, found for the whole page at once. */
@Service
public class PlayerGamesService {

  private final MyGamesService myGames;
  private final MatchQueryService matchQueries;
  private final Clock clock;

  public PlayerGamesService(MyGamesService myGames, MatchQueryService matchQueries, Clock clock) {
    this.myGames = myGames;
    this.matchQueries = matchQueries;
    this.clock = clock;
  }

  public MyGamesPage listOf(Long userId, MyGamesFilter filter) {
    MyGameList list = myGames.listOf(userId, filter);
    List<Long> gameIds = list.items().stream().map(MyGame::id).toList();
    Map<Long, Long> matchIds = matchQueries.matchIdsOfGames(gameIds);
    Instant now = clock.instant();
    List<MyGameView> items =
        list.items().stream()
            .map(game -> MyGameView.of(game, matchIds.get(game.id()), now))
            .toList();
    return new MyGamesPage(items, list.page(), list.size(), list.hasNext());
  }
}
