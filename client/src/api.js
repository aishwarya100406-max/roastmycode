// Thin API client. Token is kept in localStorage and attached automatically.

const TOKEN_KEY = 'rmc_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  signup: (email, password) =>
    request('/auth/signup', { method: 'POST', body: { email, password } }),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),
  stats: () => request('/stats'),
  history: () => request('/reviews'),
  getReview: (id) => request(`/reviews/${id}`),
  deleteReview: (id) => request(`/reviews/${id}`, { method: 'DELETE' }),
  getPublicReview: (shareId) => request(`/review/${shareId}`),
  fetchSource: (url) => request('/fetch-source', { method: 'POST', body: { url } }),
  meStats: () => request('/me/stats'),
};

/**
 * Generic streaming POST. Calls onChunk(text) as bytes arrive and resolves
 * with the Response (so callers can read headers like X-Share-Id).
 */
async function streamPost(path, body, onChunk, signal) {
  const res = await fetch(`/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Request failed');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    onChunk(decoder.decode(value, { stream: true }));
  }
  return res;
}

export async function streamReview({ code, language, context, level }, onChunk, signal) {
  const res = await streamPost('/review', { code, language, context, level }, onChunk, signal);
  return res.headers.get('X-Share-Id');
}

export async function streamPrReview({ url, level }, onChunk, signal) {
  const res = await streamPost('/pr-review', { url, level }, onChunk, signal);
  const title = res.headers.get('X-Pr-Title');
  return {
    shareId: res.headers.get('X-Share-Id'),
    title: title ? decodeURIComponent(title) : null,
  };
}

export function streamCompare({ codeA, codeB, language, context, level }, onChunk, signal) {
  return streamPost('/compare', { codeA, codeB, language, context, level }, onChunk, signal);
}

export function streamChat({ code, language, review, messages }, onChunk, signal) {
  return streamPost('/chat', { code, language, review, messages }, onChunk, signal);
}
