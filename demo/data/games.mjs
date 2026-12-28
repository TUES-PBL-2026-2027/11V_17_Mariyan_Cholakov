// Upcoming games. days counts from today, so the earliest is tomorrow; no two share a time, so
// nobody is ever booked twice. Only clubs with a known location appear in the feed.
const singles = (spec) => ({ format: 'SINGLES', joiners: [], ...spec });
const doubles = (spec) => ({ format: 'DOUBLES', joiners: [], ...spec });

export const GAMES = [
  singles({
    author: 'georgi', days: 1, hour: 18, club: 'СОК УМБАЛ Лозенец', levels: [4.0, 5.0],
    courtBooked: true, note: 'Court is booked. I will bring new balls.',
  }),
  doubles({
    author: 'nikolay', days: 1, hour: 19, club: 'MG Парадайс - Кръстова вада', levels: [3.0, 4.0],
    group: 'lozenets', joiners: ['stefan', 'elena'], courtBooked: true,
    note: 'One more for doubles.',
  }),
  singles({
    author: 'maria', days: 2, hour: 10, club: '15/40', levels: [2.5, 3.5],
    note: 'Easy rallies, no pressure.',
  }),
  singles({
    author: 'viktor', days: 2, hour: 18, club: 'ТК Раковски-Бомел 9', levels: [2.5, 3.5],
    joiners: ['desislava'],
  }),
  singles({
    author: 'dimitar', days: 3, hour: 8, club: '360 Тенис клуб (бившият БСФС)',
    levels: [3.5, 4.5], group: 'borisova', courtBooked: true,
  }),
  singles({
    author: 'ivan', days: 3, hour: 19, club: 'ТК Мир и Дружба', levels: [3.5, 4.5],
    joiners: ['nikolay'], courtBooked: true,
  }),
  doubles({
    author: 'martin', days: 4, hour: 17, club: 'ТК 1882', levels: [4.0, 5.0],
    joiners: ['radoslav', 'georgi', 'kalina'], courtBooked: true,
  }),
  singles({
    author: 'petar', days: 4, hour: 20, club: 'Бароккоспорт', levels: [3.0, 4.0],
    note: 'Indoor court, we split the fee.',
  }),
  singles({
    author: 'nikolay', days: 5, hour: 11, club: 'СОК УМБАЛ Лозенец', levels: [3.0, 4.0],
    joiners: ['viktor'],
  }),
  doubles({
    author: 'elena', days: 6, hour: 10, club: 'Тенис клуб „Каратанчева“', levels: [3.0, 4.0],
    group: 'lozenets', joiners: ['kalina'],
  }),
  singles({ author: 'boris', days: 7, hour: 9, club: '15/40', levels: [2.5, 3.0] }),
  singles({
    author: 'radoslav', days: 8, hour: 18, club: 'Овергаз Арена Тенис', levels: [4.0, 5.0],
    note: 'Looking for a three-set match.',
  }),
  doubles({
    author: 'todor', days: 9, hour: 19, club: 'ТК Раковски-Бомел 9', levels: [2.5, 3.5],
    joiners: ['desislava', 'boris'],
  }),
  singles({
    author: 'stefan', days: 10, hour: 17, club: 'MG Парадайс - Кръстова вада',
    levels: [3.0, 4.0], group: 'lozenets',
  }),
];
