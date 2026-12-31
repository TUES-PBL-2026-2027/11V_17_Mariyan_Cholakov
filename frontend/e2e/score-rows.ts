/** What the rows of a scoreboard read, whether or not a player's initials stand before the name. */
export const scoreRows = (rows: string[]) =>
  rows.map((row) => new RegExp(`^\\p{Lu}{0,2}${row.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'u'));
