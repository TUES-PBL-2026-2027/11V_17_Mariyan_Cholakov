import { describe, expect, it } from 'vitest';
import { gridRow, placesOf, rowCount, scheduleOf, sidesFor } from './draw';
import { fivePlayers, match, player } from './fixtures';
import { isOverDays, matchTitle, placeName } from './tournament-text';

const bracket = fivePlayers();
const [first, semifinals, final] = bracket.rounds;

describe('the draw', () => {
  it('keeps the gap a bye leaves', () => {
    const rows = rowCount(bracket.rounds);

    const places = [first!.matches[0]!, ...semifinals!.matches, ...final!.matches].map(gridRow);

    expect(rows).toBe(4);
    expect(places).toEqual([
      { start: 2, span: 1 },
      { start: 1, span: 2 },
      { start: 3, span: 2 },
      { start: 1, span: 4 },
    ]);
  });

  it('names who will fill an empty place by the match that decides it', () => {
    const [ana, open] = placesOf(semifinals!.matches[0]!, bracket);
    const [left, right] = placesOf(final!.matches[0]!, bracket);

    const names = [ana, open, left, right].map((place) => placeName(place, bracket));

    expect(names).toEqual([
      'Ana',
      'Winner of Georgi / Deni',
      'Winner of Semifinal 1',
      'Winner of Boris / Vera',
    ]);
  });

  it('gives the empty place to the feeder that is still open', () => {
    const later = fivePlayers();
    const [one, two] = later.rounds[1]!.matches;
    two!.winnerId = 2;
    later.rounds[2]!.matches[0]!.player2 = player(2, 'Boris');

    const [open] = placesOf(later.rounds[2]!.matches[0]!, later);

    expect(open.from?.match.id).toBe(one!.id);
  });

  it('puts the viewer first and turns the score with them', () => {
    const played = match({
      player1: player(1, 'Ana'),
      player2: player(2, 'Boris'),
      sets: [{ games1: 6, games2: 4, tiebreak1: null, tiebreak2: null, matchTiebreak: false }],
    });

    const sides = sidesFor(played, 2);

    expect(sides.players.map((one) => one?.displayName)).toEqual(['Boris', 'Ana']);
    expect(sides.sets[0]).toMatchObject({ games1: 4, games2: 6 });
  });

  it('calls a round-robin match by its round', () => {
    const table = { ...bracket, standings: [] };

    const title = matchTitle({ round: semifinals!, match: semifinals!.matches[1]! }, table);

    expect(title).toBe('Round 2');
  });
});

describe('the schedule', () => {
  it('goes by Sofia day, then time, then court', () => {
    const late = fivePlayers();
    // 01:00 in Sofia, so the next day there.
    late.rounds[2]!.matches[0]!.startsAt = '2027-01-05T23:00:00Z';

    const days = scheduleOf(late);

    expect(days.map(({ day }) => day)).toEqual(['2027-01-05', '2027-01-06']);
    expect(days[0]!.matches.map(({ match: one }) => one.id)).toEqual([4, 3, 2]);
    expect(isOverDays(late)).toBe(true);
  });
});
