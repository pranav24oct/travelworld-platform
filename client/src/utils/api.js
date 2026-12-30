const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getToken() {
  return localStorage.getItem('tw_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('tw_token', token);
  else localStorage.removeItem('tw_token');
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const rawText = await res.text();
  let data = {};
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    const isProxyDown = (res.status === 500 || res.status === 502 || res.status === 504) && !data.error;
    const message = isProxyDown
      ? 'Backend API is unreachable on http://localhost:5000. Start MongoDB and run "npm run dev:server" in a separate terminal.'
      : data.error || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.details = data.details;
    throw error;
  }
  return data;
}
