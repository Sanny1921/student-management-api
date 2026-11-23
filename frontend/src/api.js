// Single place for every backend call. The base URL is empty in development
// (Vite proxies /api to localhost:4000) and set from VITE_API_URL at build
// time for the deployed static site.
const BASE = import.meta.env.VITE_API_URL || '';

export function getToken() {
  return localStorage.getItem('sms_token');
}

export function saveSession(token, user) {
  localStorage.setItem('sms_token', token);
  localStorage.setItem('sms_user', JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem('sms_token');
  localStorage.removeItem('sms_user');
}

export function savedUser() {
  try {
    return JSON.parse(localStorage.getItem('sms_user'));
  } catch {
    return null;
  }
}

// fetch wrapper: attaches the JWT, parses JSON, and throws Error with the
// API's own error message for non-2xx responses.
export async function apiFetch(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // Non-JSON response (should not happen - backend always answers JSON).
  }
  if (!res.ok) {
    throw new Error((data && data.error) || `Request failed (${res.status})`);
  }
  return data;
}
