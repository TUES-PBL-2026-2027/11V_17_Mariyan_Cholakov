import { expect, test } from '@playwright/test';
import { configureApi, listClubs, login } from '../src/lib/api';
import { createUser } from './users';

test('a new user can sign in and load the clubs', async ({ baseURL }) => {
  const credentials = await createUser(baseURL!);
  const { token } = await login(credentials);
  configureApi({ baseUrl: baseURL, getToken: () => token });

  const clubs = await listClubs();

  expect(clubs.length).toBeGreaterThan(0);
});
