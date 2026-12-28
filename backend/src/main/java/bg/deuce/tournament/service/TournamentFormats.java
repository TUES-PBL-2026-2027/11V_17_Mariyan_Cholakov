package bg.deuce.tournament.service;

import bg.deuce.tournament.domain.TournamentFormat;
import bg.deuce.tournament.domain.TournamentFormatType;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** The formats by their type. */
@Component
public class TournamentFormats {

  private final Map<TournamentFormatType, TournamentFormat> byType;

  public TournamentFormats(List<TournamentFormat> formats) {
    this.byType =
        formats.stream().collect(Collectors.toMap(TournamentFormat::type, Function.identity()));
  }

  TournamentFormat of(TournamentFormatType type) {
    return byType.get(type);
  }
}
