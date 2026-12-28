import type {
  Account,
  Bracket,
  ClubSummary,
  CreateGameRequest,
  CreateGroupRequest,
  CreateTournamentRequest,
  DisputeRequest,
  DistrictSummary,
  DrawRequest,
  FeedFilter,
  FeedPage,
  FieldProblem,
  GameDetails,
  GameResultRequest,
  GameResultStatus,
  GoogleSignInRequest,
  GroupDetails,
  GroupRole,
  GroupSummary,
  LoginRequest,
  MatchDetails,
  MatchListQuery,
  MatchPage,
  Member,
  MyGamesPage,
  MyGamesQuery,
  Notification,
  NotificationPage,
  NotificationQuery,
  PastResultRequest,
  PlayerPage,
  ProblemDetail,
  Profile,
  ProfileRequest,
  PublicGame,
  PublicGroup,
  RankingPage,
  RankingQuery,
  RatingHistory,
  RegisterRequest,
  RenameRequest,
  SetScore,
  SlotRequest,
  TokenResponse,
  TournamentDetails,
  TournamentLink,
  TournamentSummary,
} from './api-types';

export type * from './api-types';

/** The status of an ApiError when no response arrived at all. */
export const NETWORK_ERROR_STATUS = 0;
export const FORBIDDEN_STATUS = 403;
export const NOT_FOUND_STATUS = 404;
export const CONFLICT_STATUS = 409;

const UNAUTHORIZED_STATUS = 401;

export class ApiError extends Error {
  readonly status: number;
  readonly title: string;
  readonly detail: string | undefined;
  readonly fieldErrors: FieldProblem[];

  constructor(status: number, problem: ProblemDetail, options?: ErrorOptions) {
    const title = problem.title ?? `HTTP ${status}`;
    super(problem.detail ?? title, options);
    this.name = 'ApiError';
    this.status = status;
    this.title = title;
    this.detail = problem.detail;
    this.fieldErrors = problem.errors ?? [];
  }
}

export interface ApiConfig {
  baseUrl: string;
  getToken: () => string | null;
  onUnauthorized: () => void;
}

const DEFAULT_CONFIG: ApiConfig = {
  baseUrl: '',
  getToken: () => null,
  onUnauthorized: () => {},
};

let config = DEFAULT_CONFIG;

export function configureApi(overrides: Partial<ApiConfig>): void {
  config = { ...DEFAULT_CONFIG, ...overrides };
}

interface ApiRequest {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Sign-up and sign-in must not carry an old token, or a wrong password would look expired. */
  isAnonymous?: boolean;
  /** For the server, which has no origin of its own to ask and shares no configuration. */
  baseUrl?: string;
}

function buildInit({ method, body }: ApiRequest, token: string | null): RequestInit {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  return { method, headers, body: JSON.stringify(body) };
}

async function send(url: string, init: RequestInit) {
  try {
    const response = await fetch(url, init);
    return { response, text: await response.text() };
  } catch (cause) {
    throw new ApiError(NETWORK_ERROR_STATUS, { title: 'Server unreachable' }, { cause });
  }
}

function toError(status: number, text: string): ApiError {
  if (!text) return new ApiError(status, {});
  try {
    return new ApiError(status, JSON.parse(text) as ProblemDetail);
  } catch (cause) {
    // A proxy in front of a stopped backend answers with HTML or plain text.
    return new ApiError(status, {}, { cause });
  }
}

function parseBody<T>(status: number, text: string): T {
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch (cause) {
    throw new ApiError(status, { title: 'Invalid response' }, { cause });
  }
}

async function request<T>(path: string, options: ApiRequest): Promise<T> {
  const token = options.isAnonymous ? null : config.getToken();
  const url = `${options.baseUrl ?? config.baseUrl}${path}`;
  const { response, text } = await send(url, buildInit(options, token));
  if (response.ok) return parseBody<T>(response.status, text);
  if (response.status === UNAUTHORIZED_STATUS && token) config.onUnauthorized();
  throw toError(response.status, text);
}

/** The path with what is given of the query, as it stands when nothing is. */
function withQuery(path: string, query: object): string {
  const given = Object.entries(query).filter(([, value]) => value !== undefined);
  if (given.length === 0) return path;
  return `${path}?${new URLSearchParams(given.map(([name, value]) => [name, String(value)]))}`;
}

export function register(body: RegisterRequest): Promise<Account> {
  return request('/api/auth/register', { method: 'POST', body, isAnonymous: true });
}

export function login(body: LoginRequest): Promise<TokenResponse> {
  return request('/api/auth/login', { method: 'POST', body, isAnonymous: true });
}

export function loginWithGoogle(idToken: string): Promise<TokenResponse> {
  const body: GoogleSignInRequest = { idToken };
  return request('/api/auth/google', { method: 'POST', body, isAnonymous: true });
}

export function getMe(): Promise<Account> {
  return request('/api/me', { method: 'GET' });
}

export function renameMe(body: RenameRequest): Promise<Account> {
  return request('/api/me', { method: 'PATCH', body });
}

export function getProfile(): Promise<Profile> {
  return request('/api/me/profile', { method: 'GET' });
}

export function saveProfile(body: ProfileRequest): Promise<Profile> {
  return request('/api/me/profile', { method: 'PUT', body });
}

export function listDistricts(): Promise<DistrictSummary[]> {
  return request('/api/districts', { method: 'GET' });
}

export function listClubs(districtId?: number): Promise<ClubSummary[]> {
  const query = districtId === undefined ? '' : `?districtId=${districtId}`;
  return request(`/api/clubs${query}`, { method: 'GET' });
}

export function listMyGroups(): Promise<GroupSummary[]> {
  return request('/api/me/groups', { method: 'GET' });
}

export function createGroup(body: CreateGroupRequest): Promise<GroupDetails> {
  return request('/api/groups', { method: 'POST', body });
}

export function getGroup(id: number): Promise<GroupDetails> {
  return request(`/api/groups/${id}`, { method: 'GET' });
}

export function joinGroup(inviteCode: string): Promise<GroupDetails> {
  return request(`/api/groups/join/${encodeURIComponent(inviteCode)}`, { method: 'POST' });
}

export function listMembers(groupId: number): Promise<Member[]> {
  return request(`/api/groups/${groupId}/members`, { method: 'GET' });
}

/** For an admin of the group. The players then answer it like any other score. */
export function addPastResult(groupId: number, body: PastResultRequest): Promise<MatchDetails> {
  return request(`/api/groups/${groupId}/past-results`, { method: 'POST', body });
}

export function changeRole(groupId: number, userId: number, role: GroupRole): Promise<Member> {
  return request(`/api/groups/${groupId}/members/${userId}`, { method: 'PATCH', body: { role } });
}

/** With the player's own id this is leaving the group. */
export function removeMember(groupId: number, userId: number): Promise<void> {
  return request(`/api/groups/${groupId}/members/${userId}`, { method: 'DELETE' });
}

export function replaceInviteCode(groupId: number): Promise<GroupDetails> {
  return request(`/api/groups/${groupId}/invite-code`, { method: 'POST' });
}

export function deleteGroup(groupId: number): Promise<void> {
  return request(`/api/groups/${groupId}`, { method: 'DELETE' });
}

export function getRankings({ scope, key, page, size }: RankingQuery): Promise<RankingPage> {
  const query = new URLSearchParams({ scope, page: String(page), size: String(size) });
  if (key !== undefined) query.set('key', String(key));
  return request(`/api/rankings?${query}`, { method: 'GET' });
}

/** Sends no token: it is the preview anyone with the invite link sees. */
export function getPublicGroup(inviteCode: string, baseUrl?: string): Promise<PublicGroup> {
  const path = `/api/public/groups/${encodeURIComponent(inviteCode)}`;
  return request(path, { method: 'GET', isAnonymous: true, baseUrl });
}

export function listGames(filter: FeedFilter = {}): Promise<FeedPage> {
  return request(withQuery('/api/games', filter), { method: 'GET' });
}

export function createGame(body: CreateGameRequest): Promise<GameDetails> {
  return request('/api/games', { method: 'POST', body });
}

export function getGame(id: number): Promise<GameDetails> {
  return request(`/api/games/${id}`, { method: 'GET' });
}

/** Sends no token: it is the preview anyone with the link sees. */
export function getPublicGame(code: string, baseUrl?: string): Promise<PublicGame> {
  const path = `/api/public/games/${encodeURIComponent(code)}`;
  return request(path, { method: 'GET', isAnonymous: true, baseUrl });
}

export function getGameByCode(code: string): Promise<GameDetails> {
  return request(`/api/games/by-code/${encodeURIComponent(code)}`, { method: 'GET' });
}

export function leaveGame(id: number): Promise<GameDetails> {
  return request(`/api/games/${id}/join`, { method: 'DELETE' });
}

export function cancelGame(id: number): Promise<GameDetails> {
  return request(`/api/games/${id}/cancel`, { method: 'POST' });
}

export function setCourtBooked(id: number, booked: boolean): Promise<GameDetails> {
  return request(`/api/games/${id}/court-booking`, { method: 'PUT', body: { booked } });
}

export function joinGame(id: number): Promise<GameDetails> {
  return request(`/api/games/${id}/join`, { method: 'POST' });
}

/** Only for a player of the game. */
export function getGameResult(gameId: number): Promise<GameResultStatus> {
  return request(`/api/games/${gameId}/result`, { method: 'GET' });
}

/** The caller's side is the first side of every set. */
export function enterGameResult(gameId: number, body: GameResultRequest): Promise<MatchDetails> {
  return request(`/api/games/${gameId}/result`, { method: 'POST', body });
}

export function getMatch(id: number): Promise<MatchDetails> {
  return request(`/api/matches/${id}`, { method: 'GET' });
}

/** For a player of the side that did not send the score. */
export function confirmMatch(id: number): Promise<MatchDetails> {
  return request(`/api/matches/${id}/confirm`, { method: 'POST' });
}

/** For whoever can still answer the score. */
export function disputeMatch(id: number, body: DisputeRequest): Promise<MatchDetails> {
  return request(`/api/matches/${id}/dispute`, { method: 'POST', body });
}

/** For whoever `canAnswerDispute` is true for: the proposed score then counts. */
export function acceptDispute(id: number): Promise<MatchDetails> {
  return request(`/api/matches/${id}/dispute/accept`, { method: 'POST' });
}

/** For whoever `canAnswerDispute` is true for: the match then does not count. */
export function rejectDispute(id: number): Promise<MatchDetails> {
  return request(`/api/matches/${id}/dispute/reject`, { method: 'POST' });
}

export function getPlayer(id: number): Promise<PlayerPage> {
  return request(`/api/players/${id}`, { method: 'GET' });
}

export function listMyMatches(query: MatchListQuery = {}): Promise<MatchPage> {
  return request(withQuery('/api/me/matches', query), { method: 'GET' });
}

export function listMyGames(query: MyGamesQuery): Promise<MyGamesPage> {
  return request(withQuery('/api/me/games', query), { method: 'GET' });
}

export function getRatingHistory(playerId: number): Promise<RatingHistory> {
  return request(`/api/players/${playerId}/rating-history`, { method: 'GET' });
}

export function listNotifications(query: NotificationQuery = {}): Promise<NotificationPage> {
  return request(withQuery('/api/notifications', query), { method: 'GET' });
}

export function markNotificationRead(id: number): Promise<Notification> {
  return request(`/api/notifications/${id}/read`, { method: 'POST' });
}

export function markAllNotificationsRead(): Promise<void> {
  return request('/api/notifications/read-all', { method: 'POST' });
}

export function listTournaments(groupId: number): Promise<TournamentSummary[]> {
  return request(`/api/groups/${groupId}/tournaments`, { method: 'GET' });
}

export function createTournament(
  groupId: number,
  body: CreateTournamentRequest,
): Promise<TournamentDetails> {
  return request(`/api/groups/${groupId}/tournaments`, { method: 'POST', body });
}

export function getTournament(id: number): Promise<TournamentDetails> {
  return request(`/api/tournaments/${id}`, { method: 'GET' });
}

/** The tournament a match was played in. Not found for a voided match. */
export function getMatchTournament(matchId: number): Promise<TournamentLink> {
  return request(`/api/matches/${matchId}/tournament`, { method: 'GET' });
}

export function deleteTournament(id: number): Promise<void> {
  return request(`/api/tournaments/${id}`, { method: 'DELETE' });
}

export function enterTournament(id: number): Promise<TournamentDetails> {
  return request(`/api/tournaments/${id}/entries`, { method: 'POST' });
}

export function withdrawFromTournament(id: number): Promise<TournamentDetails> {
  return request(`/api/tournaments/${id}/entries`, { method: 'DELETE' });
}

export function makeDraw(id: number, body: DrawRequest): Promise<Bracket> {
  return request(`/api/tournaments/${id}/draw`, { method: 'POST', body });
}

export function getBracket(id: number): Promise<Bracket> {
  return request(`/api/tournaments/${id}/bracket`, { method: 'GET' });
}

const matchPath = (id: number, matchId: number) => `/api/tournaments/${id}/matches/${matchId}`;

export function moveTournamentMatch(
  id: number,
  matchId: number,
  body: SlotRequest,
): Promise<Bracket> {
  return request(`${matchPath(id, matchId)}/slot`, { method: 'PUT', body });
}

export function giveWalkover(id: number, matchId: number, winnerId: number): Promise<Bracket> {
  return request(`${matchPath(id, matchId)}/walkover`, { method: 'POST', body: { winnerId } });
}

/** For an admin, when the opponent has not answered. */
export function confirmTournamentMatch(id: number, matchId: number): Promise<Bracket> {
  return request(`${matchPath(id, matchId)}/confirm`, { method: 'POST' });
}

/** The caller's side is the first side of every set. */
export function enterTournamentResult(
  id: number,
  matchId: number,
  sets: SetScore[],
): Promise<MatchDetails> {
  return request(`${matchPath(id, matchId)}/result`, { method: 'POST', body: { sets } });
}
