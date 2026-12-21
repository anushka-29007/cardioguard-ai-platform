const API_BASE = '/api';
const TOKEN_KEY = 'cardioguard_token';
const OFFLINE_QUEUE_KEY = 'cardioguard_offline_queue';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getOfflineQueue() {
  try {
    return JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function enqueueOfflineAction(action) {
  const q = getOfflineQueue();
  q.push({ ...action, queuedAt: new Date().toISOString() });
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(q));
}

export async function flushOfflineQueue() {
  const q = getOfflineQueue();
  if (!q.length) return { synced: 0 };
  const remaining = [];
  let synced = 0;
  for (const item of q) {
    try {
      await apiRequest(item.path, {
        method: item.method || 'POST',
        body: item.body,
        skipOfflineQueue: true,
      });
      synced++;
    } catch {
      remaining.push(item);
    }
  }
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  return { synced, remaining: remaining.length };
}

export async function apiRequest(path, { method = 'GET', body, isForm = false, skipOfflineQueue = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!isForm && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const resp = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(data.error || `Request failed (${resp.status})`);
    }
    return data;
  } catch (err) {
    // Support Feature 27: Basic-Phone & Offline Save with Later Sync
    if (!skipOfflineQueue && method !== 'GET' && !isForm && !navigator.onLine) {
      enqueueOfflineAction({ path, method, body });
      return { offlineQueued: true };
    }
    throw err;
  }
}
