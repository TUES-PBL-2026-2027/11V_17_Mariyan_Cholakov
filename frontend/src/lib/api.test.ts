import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  configureApi,
  getGameByCode,
  getMe,
  getPlayer,
  getPublicGame,
  listClubs,
  listMyGames,
  listMyMatches,
  listNotifications,
  login,
  loginWithGoogle,
  markAllNotificationsRead,
  markNotificationRead,
  NETWORK_ERROR_STATUS,
  register,
} from './api';

const fetchStub = vi.fn<typeof fetch>();
const CREDENTIALS = { email: 'ivan@example.com', password: 'secret-password' };

function respond(status: number, body: string | null = null) {
  fetchStub.mockResolvedValue(new Response(body, { status }));
}

function sentRequest() {
  const [url, init] = fetchStub.mock.calls[0] ?? [];
  return { url, init, headers: new Headers(init?.headers) };
}

async function failureOf(call: Promise<unknown>): Promise<ApiError> {
  const error = await call.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchStub);
  configureApi({});
});

afterEach(() => {
  fetchStub.mockReset();
  vi.unstubAllGlobals();
});

describe('requests', () => {
  it('posts the registration as JSON and returns the account', async () => {
    const account = { id: 1, email: CREDENTIALS.email, displayName: 'Ivan' };
    respond(201, JSON.stringify(account));

    const result = await register({ ...CREDENTIALS, displayName: 'Ivan' });

    expect(result).toEqual(account);
    expect(sentRequest().url).toBe('/api/auth/register');
    expect(sentRequest().init?.method).toBe('POST');
    expect(sentRequest().headers.get('Content-Type')).toBe('application/json');
  });

  it('puts the base URL and the district in the address', async () => {
    configureApi({ baseUrl: 'http://api.test' });
    respond(200, '[]');

    await listClubs(3);

    expect(sentRequest().url).toBe('http://api.test/api/clubs?districtId=3');
  });

  it('sends the token when there is one', async () => {
    configureApi({ getToken: () => 'abc' });
    respond(200, '[]');

    await listClubs();

    expect(sentRequest().headers.get('Authorization')).toBe('Bearer abc');
  });

  it('sends no authorization header without a token', async () => {
    respond(200, '[]');

    await listClubs();

    expect(sentRequest().headers.has('Authorization')).toBe(false);
  });

  it('never sends a stored token when signing in', async () => {
    configureApi({ getToken: () => 'old' });
    respond(200, '{"token":"new"}');

    await login(CREDENTIALS);

    expect(sentRequest().headers.has('Authorization')).toBe(false);
  });
});

describe('share links', () => {
  it('asks for the public preview without the token', async () => {
    configureApi({ getToken: () => 'abc' });
    respond(200, '{}');

    await getPublicGame('x7Kp');

    expect(sentRequest().url).toBe('/api/public/games/x7Kp');
    expect(sentRequest().headers.has('Authorization')).toBe(false);
  });

  it('asks the given origin, leaving the shared configuration as it was', async () => {
    respond(200, '{}');
    await getPublicGame('x7Kp', 'http://api.test');
    respond(200, '[]');
    await listClubs();

    const urls = fetchStub.mock.calls.map(([url]) => url);
    expect(urls).toEqual(['http://api.test/api/public/games/x7Kp', '/api/clubs']);
  });

  it('keeps a code from changing the address', async () => {
    respond(200, '{}');

    await getPublicGame('a/../b?c');

    expect(sentRequest().url).toBe('/api/public/games/a%2F..%2Fb%3Fc');
  });

  it('asks for the game behind a code as the signed-in player', async () => {
    configureApi({ getToken: () => 'abc' });
    respond(200, '{}');

    await getGameByCode('x7Kp');

    expect(sentRequest().url).toBe('/api/games/by-code/x7Kp');
    expect(sentRequest().headers.get('Authorization')).toBe('Bearer abc');
  });
});

describe('sign-in endpoints', () => {
  it('sends the Google ID token without a stored token', async () => {
    configureApi({ getToken: () => 'old' });
    respond(200, '{"token":"new"}');

    await loginWithGoogle('id-token');

    expect(sentRequest().url).toBe('/api/auth/google');
    expect(sentRequest().init?.body).toBe('{"idToken":"id-token"}');
    expect(sentRequest().headers.has('Authorization')).toBe(false);
  });

  it('reads the signed-in account', async () => {
    respond(200, '{}');

    await getMe();

    expect(sentRequest().url).toBe('/api/me');
  });
});

describe('empty success bodies', () => {
  it.each([200, 204])('resolves to nothing on an empty %i', async (status) => {
    respond(status);

    const result = await listClubs();

    expect(result).toBeUndefined();
  });
});

describe('errors', () => {
  it('carries the field errors of a 400', async () => {
    const errors = [{ field: 'email', code: 'Email', message: 'must be an email' }];
    respond(400, JSON.stringify({ title: 'Bad Request', detail: 'Invalid content.', errors }));

    const error = await failureOf(login(CREDENTIALS));

    expect(error).toMatchObject({
      status: 400,
      title: 'Bad Request',
      detail: 'Invalid content.',
      fieldErrors: errors,
    });
  });

  it('reads a 401 with an empty body', async () => {
    respond(401);

    const error = await failureOf(listClubs());

    expect(error).toMatchObject({ status: 401, title: 'HTTP 401', fieldErrors: [] });
  });

  it.each(['<html>Bad gateway</html>', 'Internal Server Error'])(
    'keeps the status and the cause of a non-JSON error body: %s',
    async (body) => {
      respond(502, body);

      const error = await failureOf(listClubs());

      expect(error.status).toBe(502);
      expect(error.cause).toBeInstanceOf(SyntaxError);
    },
  );

  it('rejects a success body that is not JSON', async () => {
    respond(200, '<html></html>');

    const error = await failureOf(listClubs());

    expect(error).toMatchObject({ status: 200, title: 'Invalid response' });
    expect(error.cause).toBeInstanceOf(SyntaxError);
  });

  it('marks a network failure with its own status and keeps the cause', async () => {
    const cause = new TypeError('fetch failed');
    fetchStub.mockRejectedValue(cause);

    const error = await failureOf(listClubs());

    expect(error.status).toBe(NETWORK_ERROR_STATUS);
    expect(error.cause).toBe(cause);
  });
});

describe('onUnauthorized', () => {
  it('is called when a request with a token gets 401', async () => {
    const onUnauthorized = vi.fn();
    configureApi({ getToken: () => 'expired', onUnauthorized });
    respond(401);

    await failureOf(listClubs());

    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('is not called when the request had no token', async () => {
    const onUnauthorized = vi.fn();
    configureApi({ onUnauthorized });
    respond(401);

    await failureOf(listClubs());

    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('is not called for a wrong password, even with an old token stored', async () => {
    const onUnauthorized = vi.fn();
    configureApi({ getToken: () => 'old', onUnauthorized });
    respond(401, '{"title":"Unauthorized","detail":"Wrong email or password"}');

    const error = await failureOf(login(CREDENTIALS));

    expect(error.detail).toBe('Wrong email or password');
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('is not called for other errors', async () => {
    const onUnauthorized = vi.fn();
    configureApi({ getToken: () => 'abc', onUnauthorized });
    respond(403);

    await failureOf(listClubs());

    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});

describe('the profile', () => {
  it('asks for a player by id', async () => {
    respond(200, '{}');

    await getPlayer(7);

    expect(sentRequest().url).toBe('/api/players/7');
  });

  it('asks for the matches of one status, a page of the given size', async () => {
    respond(200, '{}');

    await listMyMatches({ status: 'RESOLVED', size: 5 });

    expect(sentRequest().url).toBe('/api/me/matches?status=RESOLVED&size=5');
  });

  it('asks for one period of the games, a page at a time', async () => {
    respond(200, '{}');

    await listMyGames({ when: 'past', page: 1 });

    expect(sentRequest().url).toBe('/api/me/games?when=past&page=1');
  });

  it('asks for all the matches without a query', async () => {
    respond(200, '{}');

    await listMyMatches();

    expect(sentRequest().url).toBe('/api/me/matches');
  });
});

describe('notifications', () => {
  it('asks for a page of the given size', async () => {
    respond(200, '{}');

    await listNotifications({ size: 1 });

    expect(sentRequest().url).toBe('/api/notifications?size=1');
    expect(sentRequest().init?.method).toBe('GET');
  });

  it('marks one as read', async () => {
    respond(200, '{}');

    await markNotificationRead(7);

    expect(sentRequest().url).toBe('/api/notifications/7/read');
    expect(sentRequest().init?.method).toBe('POST');
  });

  it('marks all as read', async () => {
    respond(204);

    await markAllNotificationsRead();

    expect(sentRequest().url).toBe('/api/notifications/read-all');
    expect(sentRequest().init?.method).toBe('POST');
  });
});
