const HIDDEN = '***';

export class UnexpectedAnswer extends Error {}

export function createApi(baseUrl) {
  async function send({ method, path, token, body }) {
    try {
      return await fetch(baseUrl + path, {
        method,
        headers: headersFor(token, body),
        body: body && JSON.stringify(body),
      });
    } catch (error) {
      throw new Error(`No answer from ${baseUrl}: is the backend running?`, { cause: error });
    }
  }

  /** Answers with the parsed body, or stops the script when the status is not an expected one. */
  async function call(request, ...expected) {
    const response = await send(request);
    const text = await response.text();
    if (!expected.includes(response.status)) {
      throw new UnexpectedAnswer(describe(request, response.status, text));
    }
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }

  return { call };
}

function headersFor(token, body) {
  return {
    ...(token && { Authorization: `Bearer ${token}` }),
    ...(body && { 'Content-Type': 'application/json' }),
  };
}

function describe({ method, path, body }, status, answer) {
  const sent = body ? ` ${JSON.stringify(body, hidePassword)}` : '';
  return `${method} ${path}${sent}\nanswered ${status}: ${answer || '(empty)'}`;
}

function hidePassword(key, value) {
  return key === 'password' ? HIDDEN : value;
}
