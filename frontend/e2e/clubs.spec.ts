import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { configureApi, listClubs, login, register } from '../src/lib/api';

test('a new user can sign in and load the clubs', async ({ baseURL }) => {
  let token: string | null = null;
  configureApi({ baseUrl: baseURL, getToken: () => token });
  const credentials = { email: `e2e-${randomUUID()}@example.com`, password: randomUUID() };
  await register({ ...credentials, displayName: 'E2E player' });

  token = (await login(credentials)).token;
  const clubs = await listClubs();

  expect(clubs.length).toBeGreaterThan(0);
});
