const TOKEN_KEY = 'campusfind_access_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, isFormData = false, retry = true } = options;
  const headers = { ...(options.headers || {}) };

  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!isFormData && body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`/api/v1${path}`, {
    method,
    headers,
    credentials: 'include',
    body: isFormData ? body : body ? JSON.stringify(body) : undefined
  });

  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    const refreshRes = await fetch('/api/v1/auth/refresh', {
      method: 'POST',
      credentials: 'include'
    });
    if (refreshRes.ok) {
      const data = await parseJsonSafe(refreshRes);
      if (data.accessToken) {
        setStoredToken(data.accessToken);
        return apiRequest(path, { ...options, retry: false });
      }
    }
    setStoredToken(null);
  }

  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const err = new Error(data.message || 'Request failed');
    err.status = res.status;
    err.details = data.details;
    throw err;
  }
  return data;
}
