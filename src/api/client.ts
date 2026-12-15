export const SITE_URL = 'https://rom-system.vercel.app';
export const API_BASE = `${SITE_URL}/api/v1`;

type Envelope<T> = {
  data: T | null;
  error: string | null;
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let readToken: () => string | null = () => null;

export function bindAccessToken(reader: () => string | null) {
  readToken = reader;
}

export async function api<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  const token = readToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {...init, headers});
  let body: Envelope<T> | null = null;
  try {
    body = (await response.json()) as Envelope<T>;
  } catch {
    body = null;
  }

  if (!response.ok || !body || body.error || body.data == null) {
    throw new ApiError(
      body?.error || `Request failed (${response.status})`,
      response.status,
    );
  }
  return body.data;
}

/** Website routes that return a plain JSON object, not the /api/v1 envelope. */
export async function siteJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = readToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`${SITE_URL}${path}`, {...init, headers});
  let body: (T & { error?: string }) | null = null;
  try {
    body = (await response.json()) as T & { error?: string };
  } catch {
    body = null;
  }
  if (!response.ok || !body) {
    throw new ApiError(body?.error || `Request failed (${response.status})`, response.status);
  }
  return body;
}
