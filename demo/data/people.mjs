// All of these people are invented. strength is only for deciding who wins; the app never sees it.
function person(key, displayName, ntrp, birthYear, district, strength = ntrp) {
  const email = `${displayName.toLowerCase().replace(' ', '.')}@example.com`;
  return { key, displayName, email, ntrp, birthYear, district, strength };
}

export const PRESENTER = person('nikolay', 'Nikolay Petrov', 3.5, 1987, 'Лозенец', 3.7);

export const PLAYERS = [
  person('georgi', 'Georgi Dimitrov', 4.5, 1979, 'Лозенец'),
  person('ivan', 'Ivan Kolev', 4.0, 1990, 'Младост'),
  person('dimitar', 'Dimitar Stoyanov', 4.0, 1968, 'Изгрев', 3.9),
  person('stefan', 'Stefan Angelov', 3.5, 1983, 'Лозенец'),
  person('petar', 'Petar Iliev', 3.5, 1995, 'Студентска', 3.4),
  person('martin', 'Martin Todorov', 5.0, 1998, 'Триадица'),
  person('elena', 'Elena Marinova', 3.5, 1988, 'Лозенец', 3.3),
  person('maria', 'Maria Georgieva', 3.0, 1976, 'Средец'),
  person('kalina', 'Kalina Vasileva', 4.0, 2000, 'Младост', 4.1),
  person('boris', 'Boris Nikolov', 3.0, 1965, 'Слатина', 2.9),
  person('viktor', 'Viktor Hristov', 3.0, 1992, 'Лозенец', 3.2),
  person('desislava', 'Desislava Popova', 2.5, 1993, 'Оборище'),
  person('todor', 'Todor Yanev', 2.5, 1970, 'Триадица', 2.7),
  person('radoslav', 'Radoslav Kirilov', 4.5, 1985, 'Младост', 4.4),
];

export const GROUPS = [
  {
    key: 'lozenets',
    name: 'Lozenets Tennis',
    description: 'Neighbours who play after work and at the weekend.',
    admin: 'nikolay',
    members: [
      'georgi', 'ivan', 'stefan', 'elena', 'petar', 'viktor', 'kalina', 'desislava', 'boris',
    ],
  },
  {
    key: 'borisova',
    name: 'Borisova Mornings',
    description: 'Early matches near Borisova Garden.',
    admin: 'georgi',
    members: ['nikolay', 'dimitar', 'martin', 'todor', 'radoslav', 'ivan'],
  },
  {
    key: 'friday',
    name: 'Office Friday',
    description: 'Colleagues learning the game together.',
    admin: 'maria',
    members: ['todor', 'boris', 'desislava', 'elena'],
  },
];
