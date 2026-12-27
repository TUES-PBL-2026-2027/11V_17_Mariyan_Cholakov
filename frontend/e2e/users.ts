import { randomUUID } from 'node:crypto';
import { configureApi, listDistricts, login, register, saveProfile } from '../src/lib/api';

const BIRTH_YEAR = 1990;
const NTRP = 3.5;

async function addProfile(baseUrl: string, credentials: { email: string; password: string }) {
  const { token } = await login(credentials);
  configureApi({ baseUrl, getToken: () => token });
  const [district] = await listDistricts();
  if (!district) throw new Error('The test backend has no districts');
  await saveProfile({ districtId: district.id, ntrp: NTRP, birthYear: BIRTH_YEAR });
}

/**
 * Registers a new player through the app's own client and returns how to sign in as them.
 * Without a profile they still have onboarding ahead.
 */
export async function createUser(baseUrl: string, { withProfile = true } = {}) {
  configureApi({ baseUrl });
  const credentials = { email: `e2e-${randomUUID()}@example.com`, password: randomUUID() };
  await register({ ...credentials, displayName: 'E2E player' });
  if (withProfile) await addProfile(baseUrl, credentials);
  return credentials;
}
