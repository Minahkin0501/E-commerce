import { auth } from './firebase';

const ORIGIN = import.meta.env.VITE_API_URL || '';

async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';

  // Attach the Firebase ID token (refreshed automatically when it is about to expire)
  const user = auth.currentUser;
  if (user) headers.Authorization = `Bearer ${await user.getIdToken()}`;

  const res = await fetch(`${ORIGIN}/api${path}`, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || 'Something went wrong. Please try again.'), { status: res.status });
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  patch: (p, body) => request(p, { method: 'PATCH', body }),
  del: (p) => request(p, { method: 'DELETE' }),
};

/** Uploaded product images are served by the API under /uploads. */
export const imgUrl = (u) => (u && u.startsWith('/uploads') ? `${ORIGIN}${u}` : u);
