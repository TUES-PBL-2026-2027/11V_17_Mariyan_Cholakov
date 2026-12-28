package bg.deuce.tournament.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.LongStream;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;

class MatchSchedulerTest {

  private static final ZoneId SOFIA = ZoneId.of("Europe/Sofia");
  private static final LocalDate DAY = LocalDate.of(2027, 5, 15);

  private final MatchScheduler scheduler = new MatchScheduler();

  static Stream<List<Pairing>> everyDraw() {
    return Stream.concat(
        LongStream.rangeClosed(3, 32).mapToObj(n -> new SingleElimination().generate(seeds(n))),
        LongStream.rangeClosed(3, 8).mapToObj(n -> new RoundRobin().generate(seeds(n))));
  }

  private static List<Long> seeds(long count) {
    return LongStream.rangeClosed(1, count).boxed().toList();
  }

  @ParameterizedTest
  @MethodSource("everyDraw")
  void schedule_everyDrawAndCourtCount_hasNoClashAndKeepsTheOrder(List<Pairing> draw) {
    for (int courts = 1; courts <= DrawSettings.MAX_COURTS; courts++) {
      var settings = new DrawSettings(courts, DAY, LocalTime.of(10, 0), 90);

      Map<BracketPosition, Slot> slots = scheduler.schedule(draw, settings);

      assertThat(slots).hasSize(draw.size());
      requireNoClash(draw, slots);
      requireOrder(draw, slots);
      assertThat(slots.values())
          .allSatisfy(slot -> {
            var start = slot.startsAt().atZone(SOFIA);
            var end = slot.endsAt().atZone(SOFIA);
            assertThat(start.toLocalTime()).isAfterOrEqualTo(LocalTime.of(10, 0));
            assertThat(end.toLocalTime()).isBeforeOrEqualTo(LocalTime.of(22, 0));
            assertThat(end.toLocalDate()).isEqualTo(start.toLocalDate());
          });
    }
  }

  @Test
  void schedule_pastTheEndOfTheDay_goesOnTheNextDayAtTheSameTime() {
    var settings = new DrawSettings(1, DAY, LocalTime.of(19, 0), 90);

    List<Slot> slots =
        List.copyOf(scheduler.schedule(new RoundRobin().generate(seeds(3)), settings).values());

    // 19:00 and 20:30 fit; a third match would end at 23:30.
    assertThat(slots.stream().map(Slot::startsAt))
        .containsExactly(sofia(DAY, 19, 0), sofia(DAY, 20, 30), sofia(DAY.plusDays(1), 19, 0));
  }

  @ParameterizedTest
  @CsvSource({"2027-03-28, 19", "2027-10-31, 21"})
  void schedule_onADayTheClocksChange_startsEachTurnLaterAndEndsByTen(LocalDate day, int thatDay) {
    var settings = new DrawSettings(1, day, LocalTime.of(2, 0), 60);

    List<Slot> slots =
        List.copyOf(
            scheduler.schedule(new SingleElimination().generate(seeds(32)), settings).values());

    for (int i = 1; i < slots.size(); i++) {
      assertThat(slots.get(i).startsAt()).isAfterOrEqualTo(slots.get(i - 1).endsAt());
    }
    assertThat(slots)
        .allSatisfy(slot ->
            assertThat(slot.endsAt().atZone(SOFIA).toLocalTime())
                .isBeforeOrEqualTo(LocalTime.of(22, 0)));
    // An hour is missing from the spring day and one is added to the autumn day.
    assertThat(slots.stream().filter(slot -> dayOf(slot).equals(day))).hasSize(thatDay);
    assertThat(slots.get(thatDay).startsAt()).isEqualTo(sofia(day.plusDays(1), 2, 0));
  }

  private static LocalDate dayOf(Slot slot) {
    return slot.startsAt().atZone(SOFIA).toLocalDate();
  }

  @Test
  void schedule_matchEndingExactlyAtTen_staysOnTheDay() {
    var settings = new DrawSettings(1, DAY, LocalTime.of(20, 0), 120);

    Slot first =
        scheduler
            .schedule(new RoundRobin().generate(seeds(3)), settings)
            .values()
            .iterator()
            .next();

    assertThat(first.endsAt()).isEqualTo(sofia(DAY, 22, 0));
  }

  @Test
  void settings_outsideTheRules_throws() {
    var at = LocalTime.of(10, 0);
    assertThatThrownBy(() -> new DrawSettings(0, DAY, at, 60))
        .isInstanceOf(InvalidTournamentException.class);
    assertThatThrownBy(() -> new DrawSettings(9, DAY, at, 60))
        .isInstanceOf(InvalidTournamentException.class);
    assertThatThrownBy(() -> new DrawSettings(1, DAY, at, 75))
        .isInstanceOf(InvalidTournamentException.class);
    assertThatThrownBy(() -> new DrawSettings(1, DAY, LocalTime.of(21, 30), 60))
        .isInstanceOf(InvalidTournamentException.class);
  }

  private static Instant sofia(LocalDate day, int hour, int minute) {
    return day.atTime(hour, minute).atZone(SOFIA).toInstant();
  }

  private static void requireNoClash(List<Pairing> draw, Map<BracketPosition, Slot> slots) {
    for (int i = 0; i < draw.size(); i++) {
      for (int j = i + 1; j < draw.size(); j++) {
        Slot one = slots.get(draw.get(i).at());
        Slot other = slots.get(draw.get(j).at());
        if (!one.overlaps(other)) {
          continue;
        }
        assertThat(one.courtLabel()).isNotEqualTo(other.courtLabel());
        var players = new ArrayList<>(playersOf(draw.get(i)));
        players.retainAll(playersOf(draw.get(j)));
        assertThat(players).isEmpty();
      }
    }
  }

  private static void requireOrder(List<Pairing> draw, Map<BracketPosition, Slot> slots) {
    draw.stream()
        .filter(pairing -> pairing.next() != null)
        .forEach(feeder ->
            assertThat(slots.get(feeder.at()).endsAt())
                .isBeforeOrEqualTo(slots.get(feeder.next()).startsAt()));
  }

  private static List<Long> playersOf(Pairing pairing) {
    return Stream.of(pairing.player1Id(), pairing.player2Id())
        .filter(java.util.Objects::nonNull)
        .toList();
  }
}
