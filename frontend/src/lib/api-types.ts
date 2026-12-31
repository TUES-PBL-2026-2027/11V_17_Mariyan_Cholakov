/** The JSON shapes of the backend, named after its Java records. */

export interface FieldProblem {
  field: string;
  code: string;
  message: string;
}

export interface ProblemDetail {
  title?: string;
  detail?: string;
  errors?: FieldProblem[];
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface GoogleSignInRequest {
  idToken: string;
}

export interface RenameRequest {
  displayName: string;
}

export interface Account {
  id: number;
  email: string;
  displayName: string;
}

export interface TokenResponse {
  token: string;
}

export interface ClubSummary {
  id: number;
  name: string;
  address: string;
  clickplayUrl: string | null;
  /** The club's own site. */
  websiteUrl: string | null;
  districtId: number | null;
}

export interface ProfileRequest {
  ntrp: number;
  birthYear: number;
  districtId: number;
}

export interface Profile {
  ntrp: number;
  birthYear: number;
  districtId: number;
  districtName: string;
}

export interface DistrictSummary {
  id: number;
  name: string;
}

export type GameFormat = 'SINGLES' | 'DOUBLES';

export type GameStatus = 'OPEN' | 'FULL' | 'CANCELLED';

/** What the feed is narrowed by; the dates are ISO instants and both ends count. */
export interface FeedFilter {
  levelMin?: number;
  levelMax?: number;
  from?: string;
  to?: string;
  groupId?: number;
  maxDistanceKm?: number;
  page?: number;
  size?: number;
}

export interface FeedItem {
  id: number;
  clubId: number;
  clubName: string;
  format: GameFormat;
  startsAt: string;
  endsAt: string;
  levelMin: number;
  levelMax: number;
  freeSpots: number;
  capacity: number;
  groupId: number | null;
  courtBooked: boolean;
  joined: boolean;
  distanceKm: number;
  note: string | null;
  /** Those in the game, in the order they joined. */
  players: FeedPlayer[];
}

export interface FeedPlayer {
  userId: number;
  displayName: string;
  ntrp: number | null;
}

export interface FeedPage {
  items: FeedItem[];
  page: number;
  size: number;
  hasNext: boolean;
}

export interface Player {
  userId: number;
  displayName: string;
  ntrp: number | null;
  rating: number | null;
  provisional: boolean;
}

export interface GameDetails {
  id: number;
  authorId: number;
  groupId: number | null;
  clubId: number;
  clubName: string;
  format: GameFormat;
  startsAt: string;
  endsAt: string;
  levelMin: number;
  levelMax: number;
  status: GameStatus;
  courtBooked: boolean;
  note: string | null;
  shareCode: string;
  capacity: number;
  freeSpots: number;
  participants: Player[];
}

/** What anyone holding a share link may know of its game. */
export interface PublicGame {
  startsAt: string;
  endsAt: string;
  clubName: string;
  format: GameFormat;
  levelMin: number;
  levelMax: number;
  freeSpots: number;
  status: GameStatus;
}

export interface CreateGameRequest {
  clubId: number;
  groupId?: number;
  format: GameFormat;
  startsAt: string;
  endsAt: string;
  levelMin: number;
  levelMax: number;
  courtBooked?: boolean;
  note?: string;
}

export type GroupRole = 'MEMBER' | 'ADMIN';

export interface GroupSummary {
  id: number;
  name: string;
  role: GroupRole;
  memberCount: number;
}

export interface CreateGroupRequest {
  name: string;
  description?: string;
}

/** A group as one of its members sees it. */
export interface GroupDetails {
  id: number;
  name: string;
  description: string | null;
  inviteCode: string;
  memberCount: number;
  myRole: GroupRole;
}

/** What anyone holding an invite link may know of its group. */
export interface PublicGroup {
  name: string;
  memberCount: number;
}

export interface Member {
  userId: number;
  displayName: string;
  role: GroupRole;
  joinedAt: string;
}

export interface RankingEntry {
  position: number;
  userId: number;
  displayName: string;
  rating: number;
}

export interface RankingQuery {
  scope: 'city' | 'district' | 'age' | 'group';
  /** What the scope is narrowed to, such as a group's id; the city needs none. */
  key?: number;
  page: number;
  size: number;
}

/** `me` is the caller's own line, whatever page it is on; null when they are not ranked. */
export interface RankingPage {
  entries: RankingEntry[];
  me: RankingEntry | null;
  page: number;
  size: number;
}

/** A set from the first side's point of view. A match tiebreak has points and no games. */
export interface SetScore {
  games1: number | null;
  games2: number | null;
  tiebreak1: number | null;
  tiebreak2: number | null;
  matchTiebreak: boolean;
}

export type MatchStatus =
  'AWAITING_CONFIRMATION' | 'CONFIRMED' | 'DISPUTED' | 'RESOLVED' | 'VOIDED';

export interface SidePlayer {
  userId: number;
  displayName: string;
}

/** `OTHER` is read from old disputes only; a new one cannot be raised with it. */
export type DisputeReason = 'WRONG_SCORE' | 'DIDNT_PLAY' | 'OTHER';

/** `KEPT_SCORE` is read from old disputes only. */
export type DisputeResolution = 'KEPT_SCORE' | 'USED_PROPOSAL' | 'VOIDED';

export interface DisputeDetails {
  reason: DisputeReason;
  comment: string | null;
  /** From the first side's point of view, like the match's own sets. */
  proposedSets: SetScore[] | null;
  raisedBy: number;
  resolution: DisputeResolution | null;
  resolvedAt: string | null;
}

export interface PastResultRequest {
  format: GameFormat;
  playedAt: string;
  side1: number[];
  side2: number[];
  sets: SetScore[];
}

export interface DisputeRequest {
  reason: Exclude<DisputeReason, 'OTHER'>;
  comment?: string;
  /** Required for a wrong score, and from the first side's point of view. */
  proposedSets?: SetScore[];
}

export interface MatchDetails {
  id: number;
  source: 'GAME' | 'PAST_RESULT' | 'TOURNAMENT';
  format: GameFormat;
  status: MatchStatus;
  playedAt: string;
  groupId: number | null;
  gamePostId: number | null;
  enteredBy: number;
  side1: SidePlayer[];
  side2: SidePlayer[];
  sets: SetScore[];
  winnerSide: 1 | 2;
  confirmDeadline: string;
  confirmedAt: string | null;
  canAnswer: boolean;
  /** Whether the viewer may accept or reject the proposed score of a disputed match. */
  canAnswerDispute: boolean;
  dispute: DisputeDetails | null;
}

export interface GameResultStatus {
  matchId: number | null;
  canEnterResult: boolean;
}

export interface GameResultRequest {
  /** Doubles only, and required there. */
  partnerId?: number;
  sets: SetScore[];
}

export interface RatingHistoryEntry {
  /** Null unless the history is the viewer's own. */
  matchId: number | null;
  ratingBefore: number;
  ratingAfter: number;
  change: number;
  ratedAt: string;
}

export interface RatingHistory {
  rating: number;
  deviation: number;
  ratedMatches: number;
  provisional: boolean;
  /** Oldest first. */
  entries: RatingHistoryEntry[];
}

/** The next level is null at the top one. */
export interface LevelProgress {
  level: number;
  nextLevel: number | null;
  percent: number;
}

/** One match between two players as the viewer saw it: their own side's score first. */
export interface HeadToHeadMatch {
  matchId: number;
  playedAt: string;
  sets: SetScore[];
  won: boolean;
}

export interface HeadToHead {
  wins: number;
  losses: number;
  matches: HeadToHeadMatch[];
}

/** What anyone signed in may see of a player. */
export interface PlayerPage {
  id: number;
  displayName: string;
  /** The level the player picked; `levelProgress` has the one their rating has reached. */
  ntrp: number;
  districtName: string;
  rating: number;
  provisional: boolean;
  ratedMatches: number;
  /** Null while the rating is provisional. */
  levelProgress: LevelProgress | null;
  unagreedMatches: number;
  /** Null on the viewer's own page. */
  headToHead: HeadToHead | null;
}

export interface PlayerName {
  userId: number;
  displayName: string;
}

/** One of the caller's games, with the match entered for it and whether a result may be now. */
export interface MyGame {
  id: number;
  clubId: number;
  clubName: string;
  format: GameFormat;
  startsAt: string;
  endsAt: string;
  courtBooked: boolean;
  status: GameStatus;
  hosting: boolean;
  capacity: number;
  freeSpots: number;
  /** The others in the game, not the caller. */
  players: PlayerName[];
  matchId: number | null;
  canEnterResult: boolean;
}

/** Upcoming are those not ended yet, soonest first; past are newest first. */
export interface MyGamesQuery {
  when: 'upcoming' | 'past';
  page?: number;
  size?: number;
}

/** Pages are counted from 0. */
export interface MyGamesPage {
  items: MyGame[];
  page: number;
  size: number;
  hasNext: boolean;
}

export interface MatchListQuery {
  status?: MatchStatus;
  page?: number;
  size?: number;
}

/** Newest first by when they were played; pages are counted from 0. */
export interface MatchPage {
  items: MatchDetails[];
  page: number;
  size: number;
  hasNext: boolean;
}

export type NotificationKind =
  | 'PLAYER_JOINED'
  | 'PLAYER_LEFT'
  | 'GAME_CANCELLED'
  | 'SCORE_TO_CONFIRM'
  | 'SCORE_DISPUTED'
  | 'DISPUTE_SETTLED'
  | 'MATCH_VOIDED'
  | 'TOURNAMENT_DRAWN'
  | 'TOURNAMENT_MATCH';

/** What a notification is about, by id. A kind carries only the ids that belong to it. */
export interface NotificationPayload {
  gameId?: number;
  matchId?: number;
  tournamentId?: number;
  opponentId?: number;
  /** Missing when the game was cancelled because its group was deleted. */
  cancelledById?: number;
  /** Missing when a proposed score counted because nobody answered it in time. */
  settledById?: number;
}

export interface Notification {
  id: number;
  /** The server may send kinds that this version of the app doesn't know. */
  kind: NotificationKind | (string & {});
  payload: NotificationPayload;
  /** Null when nobody did the thing or their name is unknown. */
  actorName: string | null;
  /** Null while it is unread. */
  readAt: string | null;
  createdAt: string;
}

export interface NotificationQuery {
  page?: number;
  size?: number;
}

/** Newest first; pages are counted from 0. `unreadCount` counts every page. */
export interface NotificationPage {
  items: Notification[];
  page: number;
  size: number;
  hasNext: boolean;
  unreadCount: number;
}

export type TournamentFormat = 'SINGLE_ELIMINATION' | 'ROUND_ROBIN';

export type TournamentStatus = 'OPEN' | 'RUNNING' | 'FINISHED';

/** A tournament in a group's list. The winner is null until it is finished. */
export interface TournamentSummary {
  id: number;
  name: string;
  format: TournamentFormat;
  status: TournamentStatus;
  /** A day such as "2026-11-24", with no time. */
  startsOn: string;
  entrantCount: number;
  entered: boolean;
  winner: PlayerName | null;
}

/** An entrant with their current rating; the seed is null until the draw is made. */
export interface Entrant {
  userId: number;
  displayName: string;
  rating: number;
  provisional: boolean;
  seed: number | null;
}

/** A tournament as one viewer sees it. */
export interface TournamentDetails extends TournamentSummary {
  groupId: number;
  canManage: boolean;
  canEnter: boolean;
  canDelete: boolean;
  /** No more players can enter. */
  full: boolean;
  /** In seed order once drawn; until then in the order they entered. */
  entrants: Entrant[];
}

export interface TournamentLink {
  id: number;
  name: string;
}

export interface BracketPlayer {
  userId: number;
  displayName: string;
  seed: number;
}

export interface BracketMatch {
  id: number;
  round: number;
  /** From 1; a bye leaves a gap. */
  position: number;
  /** Null until known. */
  player1: BracketPlayer | null;
  player2: BracketPlayer | null;
  /** The matches that decide the players. */
  feeders: number[];
  courtLabel: string;
  startsAt: string;
  endsAt: string;
  /** The entered score, if any. */
  matchId: number | null;
  matchStatus: MatchStatus | null;
  /** From the first player's side. */
  sets: SetScore[];
  winnerId: number | null;
  walkover: boolean;
  /** Its time is now and it has no score. */
  live: boolean;
  canEnterResult: boolean;
  canConfirm: boolean;
  canGiveWalkover: boolean;
  canMove: boolean;
  /** Whether the viewer may read the match behind `matchId`. */
  canOpenScore: boolean;
}

export type RoundName = 'FINAL' | 'SEMIFINALS' | 'QUARTERFINALS' | 'ROUND';

export interface BracketRound {
  number: number;
  name: RoundName;
  matches: BracketMatch[];
}

/** A line of a round-robin table. */
export interface TableRow {
  position: number;
  userId: number;
  displayName: string;
  seed: number;
  played: number;
  wins: number;
  losses: number;
  setsWon: number;
  setsLost: number;
  gamesWon: number;
  gamesLost: number;
}

/** `standings` is null for elimination; `myNextMatchId` when the viewer has no undecided match. */
export interface Bracket {
  rounds: BracketRound[];
  standings: TableRow[] | null;
  myNextMatchId: number | null;
}

export interface CreateTournamentRequest {
  name: string;
  format: TournamentFormat;
  startsOn: string;
}

/** `firstMatchAt` is Sofia's time of day, "HH:mm". */
export interface DrawRequest {
  /** Becomes the tournament's date. Left out, that date stays. */
  startsOn?: string;
  courts: number;
  firstMatchAt: string;
  matchMinutes: number;
}

export interface SlotRequest {
  courtLabel: string;
  startsAt: string;
}
