import { randomUUID } from 'node:crypto';
import { configureApi, listDistricts, login, register, saveProfile } from '../src/lib/api';

const BIRTH_YEAR = 1990;
const NTRP = 3.5;

export interface Credentials {
  email: string;
  password: string;
}

/** Makes the client's next calls as this player. The client is shared, so one player at a time. */
export async function actAs(baseUrl: string, credentials: Credentials) {
  configureApi({ baseUrl });
  const { token } = await login(credentials);
  configureApi({ baseUrl, getToken: () => token });
}

async function addProfile(baseUrl: string, credentials: Credentials, districtName?: string) {
  await actAs(baseUrl, credentials);
  const districts = await listDistricts();
  const district = districtName ? districts.find((one) => one.name === districtName) : districts[0];
  if (!district) throw new Error('The test backend has no districts');
  await saveProfile({ districtId: district.id, ntrp: NTRP, birthYear: BIRTH_YEAR });
}

interface PlayerOptions {
  withProfile?: boolean;
  district?: string;
  name?: string;
}

/**
 * Registers a new player through the app's own client and returns how to sign in as them.
 * Without a profile they still have onboarding ahead.
 */
export async function createUser(
  baseUrl: string,
  { withProfile = true, district, name = 'E2E player' }: PlayerOptions = {},
) {
  configureApi({ baseUrl });
  const credentials = { email: `e2e-${randomUUID()}@example.com`, password: randomUUID() };
  await register({ ...credentials, displayName: name });
  if (withProfile) await addProfile(baseUrl, credentials, district);
  return credentials;
}
