const LOCAL_HOSTS = ['localhost', '127.0.0.1'];
const REMOTE_FLAG = '--allow-remote';
const MIN_PASSWORD_LENGTH = 8;
// BCrypt reads no more than this, so the backend refuses anything longer.
const MAX_PASSWORD_BYTES = 72;

export function readConfig(env, args) {
  const api = new URL(requireApiUrl(env.DEMO_API_URL));
  requireLocal(api, args);
  return {
    apiUrl: api.origin,
    webUrl: new URL(env.DEMO_WEB_URL ?? 'http://localhost:3000').origin,
    password: requirePassword(env.DEMO_PASSWORD),
  };
}

// No default: the usual port is the everyday backend's, and filling that one cannot be undone.
function requireApiUrl(address) {
  if (!address) {
    throw new Error(
      'Set DEMO_API_URL to the backend of the demo database, for example http://localhost:8083.',
    );
  }
  return address;
}

// The script creates accounts that all share one password, which must not reach a real server by
// a forgotten setting.
function requireLocal(api, args) {
  if (!LOCAL_HOSTS.includes(api.hostname) && !args.includes(REMOTE_FLAG)) {
    throw new Error(
      `${api.hostname} is not this computer. Add ${REMOTE_FLAG} if you really mean to fill it.`,
    );
  }
}

function requirePassword(password) {
  if (!password) {
    throw new Error('Set DEMO_PASSWORD to the password the demo accounts should have.');
  }
  if (password.length < MIN_PASSWORD_LENGTH || Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
    throw new Error(
      `DEMO_PASSWORD needs at least ${MIN_PASSWORD_LENGTH} characters and at most ${MAX_PASSWORD_BYTES} bytes.`,
    );
  }
  return password;
}
