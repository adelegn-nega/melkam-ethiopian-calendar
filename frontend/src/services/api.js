const API_ROOT = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const API_BASE_URL = /\/api$/i.test(API_ROOT) ? API_ROOT : `${API_ROOT}/api`;
let authToken = '';
let inFlightRequests = 0;
let hasApiError = false;
const statusListeners = new Set();

function getSyncStatus() {
  return {
    online: typeof navigator === 'undefined' || navigator.onLine,
    syncing: inFlightRequests > 0,
    error: hasApiError,
  };
}

function notifyStatus() {
  const status = getSyncStatus();
  statusListeners.forEach((listener) => listener(status));
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', notifyStatus);
  window.addEventListener('offline', notifyStatus);
}

function setAuthToken(token) {
  authToken = token || '';
}

async function request(path, options = {}) {
  inFlightRequests += 1;
  notifyStatus();
  try {
    let response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          ...options.headers,
        },
      });
    } catch {
      hasApiError = true;
      throw new Error(`Could not connect to the calendar API at ${API_BASE_URL}. Check that the backend and frontend servers are running.`);
    }

    if (!response.ok) {
      hasApiError = response.status >= 500;
      let message = `Request failed (${response.status})`;
      try {
        const body = await response.json();
        if (body.error) message = body.error;
      } catch {
        // The API may return an empty body for errors such as 204 responses.
      }
      throw new Error(message);
    }

    hasApiError = false;
    if (response.status === 204) return null;
    return response.json();
  } finally {
    inFlightRequests -= 1;
    notifyStatus();
  }
}

export const api = {
  setAuthToken,
  getSyncStatus,
  subscribeStatus(listener) {
    statusListeners.add(listener);
    listener(getSyncStatus());
    return () => statusListeners.delete(listener);
  },
  register: (fullName, email, password) => request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ full_name: fullName, email, password }),
  }),
  login: (email, password) => request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),
  getMe: () => request('/auth/me'),
  getToday: () => request('/calendar/today'),
  getMonth: (year, month) => request(`/calendar/month/${year}/${month}`),
  getBahireHasab: (year) => request(`/calendar/bahire-hasab/${year}`),
  getHolidays: (year) => request(`/holidays/${year}`),
  getEvents: (year, month) => request(
    year !== undefined && month !== undefined
      ? `/events?eth_year=${year}&eth_month=${month}`
      : '/events',
  ),
  getUpcomingEvents: (from) => request(`/events/upcoming?from=${encodeURIComponent(from)}`),
  getEvent: (id) => request(`/events/${id}`),
  convertToEthiopian: (date) => request(`/calendar/convert?type=toEth&date=${encodeURIComponent(date)}`),
  convertToGregorian: ({ year, month, day }) =>
    request(`/calendar/convert?type=toGreg&year=${year}&month=${month}&day=${day}`),
  createEvent: (event) => request('/events', { method: 'POST', body: JSON.stringify(event) }),
  updateEvent: (id, event) => request(`/events/${id}`, { method: 'PUT', body: JSON.stringify(event) }),
  deleteEvent: (id) => request(`/events/${id}`, { method: 'DELETE' }),
  getCustomHolidays: () => request('/custom-holidays'),
  createCustomHoliday: (holiday) => request('/custom-holidays', {
    method: 'POST',
    body: JSON.stringify(holiday),
  }),
  updateCustomHoliday: (id, holiday) => request(`/custom-holidays/${id}`, {
    method: 'PUT',
    body: JSON.stringify(holiday),
  }),
  deleteCustomHoliday: (id) => request(`/custom-holidays/${id}`, { method: 'DELETE' }),
};
