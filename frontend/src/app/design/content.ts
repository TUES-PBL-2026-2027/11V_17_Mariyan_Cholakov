// Sample content for this gallery only. It is not product text, so it stays out of en.json,
// where it would be translated along with the app.

export const GAMES = [
  { time: '18:00', club: 'Lozenets Tennis Club', meta: '3.5–4.0 · 2.1 km', state: 'open' },
  { time: '20:00', club: 'Borovo Courts', meta: '4.0–4.5 · 3.4 km', state: 'joined' },
  { time: '19:30', club: 'Studentski Grad Courts', meta: '3.5–4.5 · 4.1 km', state: 'full' },
] as const;

export const PLAYERS = [
  { name: 'Stefan K.', district: 'Mladost', rating: 1671 },
  { name: 'Георги Петров', district: 'Studentski', rating: 1658 },
];

export const DISPUTE_REASONS = [
  { value: 'score', label: 'Wrong score' },
  { value: 'not-played', label: "Didn't play" },
  { value: 'other', label: 'Other' },
] as const;

export const RANKING_SCOPES = [
  { value: 'city', label: 'City' },
  { value: 'area', label: 'Area' },
  { value: 'group', label: 'Group' },
] as const;

export const THEMES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

export const THEME_LEGEND = 'Theme';

export const PAGE_TITLE = 'Components';

export const SECTIONS = {
  rows: 'Rows',
  buttons: 'Buttons',
  selection: 'Selection',
  sheet: 'Sheet',
  fieldError: 'Field error',
  emptyState: 'Empty state',
  headerBack: 'Header with back',
};

export const HEADER = {
  user: 'Mariyan K.',
  badge: 'New',
  title: 'Rankings',
  sub: 'Singles · Sofia',
  scopeLegend: 'Scope',
};

export const ROWS = {
  join: 'Join',
  full: 'Full',
  joined: "You're in",
  host: 'Nikolay V.',
  oneWordName: 'Mariyan',
};

export const BUTTONS = {
  join: 'Join',
  cancel: 'Cancel',
  disabled: 'Disabled',
  pending: 'Joining',
  link: 'Home page',
  save: 'Save',
  disabledLarge: 'Send dispute',
  pinned: 'Post game',
};

export const SELECTION = {
  reasonLegend: 'Reason',
  level: '3.5–4.5',
  date: 'This week',
  distance: '≤5 km',
};

export const RATING_HELP = {
  title: 'How ratings work',
  text: 'Both players confirm the score. Then your rating moves: beating a stronger player is worth more. A score nobody answers is confirmed after 48 hours.',
  close: 'Got it',
};

export const FEEDBACK = {
  emailLabel: 'Email',
  email: 'mariyan@',
  emptyTitle: 'No games yet',
  emptyText: 'Post one and share it with your group.',
  emptyAction: 'Post a game',
};
