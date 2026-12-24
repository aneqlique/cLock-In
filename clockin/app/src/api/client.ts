import Constants from 'expo-constants';

// While developing, the backend runs on the same computer as Expo, so its
// address also works from a real phone on the same Wi-Fi.
const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
const BASE = (process.env.EXPO_PUBLIC_API_URL || `http://${devHost || 'localhost'}:8000`).replace(/\/+$/, '');

let token: string | null = null;
let onUnauthorized: () => void = () => {};

export const setToken = (value: string | null) => {
  token = value;
};
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler;
};

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** Errors always carry a message that is safe to show. */
export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), isForm ? 60000 : 15000);
  const sentToken = token;
  let res: Response;
  let data: any = null;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(sentToken ? { Authorization: `Bearer ${sentToken}` } : null),
        ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : null),
      },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
    data = await res.json().catch(() => null);
  } catch (e) {
    if (__DEV__) console.warn(`${method} ${path} failed`, e);
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    const message = data?.message || 'Something went wrong. Please try again.';
    // The session expired. Ignore answers to requests from an older session.
    if (sentToken && sentToken === token && (res.status === 401 || message === 'Invalid token')) onUnauthorized();
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export const errorMessage = (e: unknown) =>
  e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.';
