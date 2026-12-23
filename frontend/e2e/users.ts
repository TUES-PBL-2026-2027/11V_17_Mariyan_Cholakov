import { randomUUID } from 'node:crypto';
import { configureApi, register } from '../src/lib/api';

/** Registers a new player through the app's own client and returns how to sign in as them. */
export async function createUser(baseUrl: string) {
  configureApi({ baseUrl });
  const credentials = { email: `e2e-${randomUUID()}@example.com`, password: randomUUID() };
  await register({ ...credentials, displayName: 'E2E player' });
  return credentials;
}
