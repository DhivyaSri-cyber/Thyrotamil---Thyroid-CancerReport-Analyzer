const BASE = 'https://thyrotamil-br3thqor2-dhivyasri0308-3933.vercel.app/api';

export const getToken = () => localStorage.getItem('tm_token');
export const setToken = (t) => (t ? localStorage.setItem('tm_token', t) : localStorage.removeItem('tm_token'));


async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  } catch {
    throw new Error('சேவையகத்துடன் இணைக்க முடியவில்லை. இணைய இணைப்பைச் சரிபார்க்கவும்.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) { setToken(null); window.dispatchEvent(new Event('tm-logout')); }
    throw new Error(data.message || 'ஏதோ தவறு நடந்தது');
  }
  return data;
}

export const api = {
  register: (b) => request('/auth/register', { method: 'POST', body: b }),
  login: (b) => request('/auth/login', { method: 'POST', body: b }),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (token, password) => request(`/auth/reset-password/${encodeURIComponent(token)}`, { method: 'POST', body: { password } }),
  me: () => request('/auth/me'),
  uploadReport: (file) => { const f = new FormData(); f.append('report', file); return request('/reports', { method: 'POST', form: f }); },
  reports: () => request('/reports'),
  report: (id) => request(`/reports/${id}`),
  deleteReport: (id) => request(`/reports/${id}`, { method: 'DELETE' }),
  reminders: () => request('/reminders'),
  addReminder: (b) => request('/reminders', { method: 'POST', body: b }),
  updateReminder: (id, b) => request(`/reminders/${id}`, { method: 'PATCH', body: b }),
  deleteReminder: (id) => request(`/reminders/${id}`, { method: 'DELETE' }),
  notifications: () => request('/notifications'),
  readAll: () => request('/notifications/read-all', { method: 'POST' }),
  testNotification: () => request('/notifications/test', { method: 'POST' }),
  vapidKey: () => request('/notifications/vapid-public-key'),
  subscribe: (sub) => request('/notifications/subscribe', { method: 'POST', body: sub }),
  unsubscribe: (endpoint) => request('/notifications/unsubscribe', { method: 'POST', body: { endpoint } }),
};
