import { offlineStore } from './offlineStore.js';
import {
  calculateBahireHasab,
  getHolidaysForYear,
  getMonthCalendarData,
  getTodayCalendarData,
  normalizeGregorianDate,
  toEthiopian,
  toGregorian,
} from '../utils/calendar.js';

const API_ROOT = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const API_BASE_URL = /\/api$/i.test(API_ROOT) ? API_ROOT : `${API_ROOT}/api`;
let authToken = '';
let currentUserId = null;
let inFlightRequests = 0;
let pendingChanges = 0;
let hasApiError = false;
let queueSyncError = false;
let queueSyncInProgress = false;
const statusListeners = new Set();

function getSyncStatus() {
  return {
    online: typeof navigator === 'undefined' || navigator.onLine,
    syncing: inFlightRequests > 0 || queueSyncInProgress,
    pendingChanges,
    error: hasApiError || queueSyncError,
  };
}

function notifyStatus() {
  const status = getSyncStatus();
  statusListeners.forEach((listener) => listener(status));
}

function updatePendingCount() {
  if (!currentUserId) {
    pendingChanges = 0;
    return;
  }
  try {
    pendingChanges = offlineStore.getPendingMutations(currentUserId).length;
  } catch (error) {
    queueSyncError = true;
    console.error('Could not read the pending offline calendar changes:', error);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', notifyStatus);
  window.addEventListener('offline', notifyStatus);
}

function setAuthToken(token) {
  authToken = token || '';
}

function setUserId(userId) {
  const normalizedId = userId == null ? null : String(userId);
  if (currentUserId === normalizedId) return;
  currentUserId = normalizedId;
  queueSyncError = false;
  updatePendingCount();
  notifyStatus();
}

async function request(path, options = {}) {
  const { skipAuth = false, healthProbe = false, ...fetchOptions } = options;
  inFlightRequests += 1;
  notifyStatus();
  try {
    let response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...fetchOptions,
        headers: {
          ...(fetchOptions.body ? { 'Content-Type': 'application/json' } : {}),
          ...(!skipAuth && authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          ...fetchOptions.headers,
        },
      });
    } catch (cause) {
      hasApiError = true;
      const error = new Error(`Could not connect to the calendar API at ${API_BASE_URL}. Check that the backend and frontend servers are running.`);
      error.networkError = true;
      error.cause = cause;
      throw error;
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
      const error = new Error(message);
      error.status = response.status;
      throw error;
    }

    if (healthProbe) hasApiError = false;
    if (response.status === 204) return null;
    return response.json();
  } finally {
    inFlightRequests -= 1;
    notifyStatus();
  }
}

function isUnavailable(error) {
  return (typeof navigator !== 'undefined' && !navigator.onLine) ||
    error?.networkError === true ||
    Number(error?.status) >= 500;
}

function saveCache(action) {
  try {
    action();
  } catch (error) {
    console.error('Could not save an offline calendar snapshot:', error);
  }
}

async function readWithFallback(load, cache, getFallback) {
  try {
    const data = await load();
    saveCache(() => cache(data));
    return data;
  } catch (error) {
    if (isUnavailable(error)) {
      const fallback = getFallback();
      if (fallback !== null) return fallback;
    }
    throw error;
  }
}

async function mutate(entity, method, id, payload, localFields, path, responseKey) {
  const isLocalId = typeof id === 'string' && id.startsWith(`offline-${entity}-`);
  if ((typeof navigator !== 'undefined' && !navigator.onLine) ||
      isLocalId) {
    return queueMutation(entity, method, id, payload, localFields, responseKey);
  }

  try {
    const response = await request(path, {
      method: method === 'create' ? 'POST' : method === 'update' ? 'PUT' : 'DELETE',
      ...(method !== 'delete' ? { body: JSON.stringify(payload) } : {}),
    });
    if (currentUserId) {
      const record = response?.[responseKey];
      saveCache(() => offlineStore.commitServerMutation(
        currentUserId,
        entity,
        method,
        id,
        record,
      ));
    }
    return response;
  } catch (error) {
    if (!isUnavailable(error)) throw error;
    return queueMutation(entity, method, id, payload, localFields, responseKey);
  }
}

function queueMutation(entity, method, id, payload, localFields, responseKey) {
  if (!currentUserId) {
    throw new Error('Sign in while online once before saving calendar changes offline.');
  }
  const record = offlineStore.enqueueMutation(
    currentUserId,
    entity,
    method,
    id,
    payload,
    localFields,
  );
  queueSyncError = false;
  updatePendingCount();
  notifyStatus();
  return { [responseKey]: record, queued: true };
}

async function syncPendingMutations(userId) {
  if (!userId || !authToken || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return { eventsChanged: false, customHolidaysChanged: false };
  }
  if (queueSyncInProgress) return { eventsChanged: false, customHolidaysChanged: false };

  queueSyncInProgress = true;
  queueSyncError = false;
  notifyStatus();
  const changes = { eventsChanged: false, customHolidaysChanged: false };
  try {
    while (typeof navigator === 'undefined' || navigator.onLine) {
      const [operation] = offlineStore.getPendingMutations(userId);
      if (!operation) break;

      const targetId = offlineStore.resolveMutationId(userId, operation);
      const route = operation.entity === 'event' ? '/events' : '/custom-holidays';
      const responseKey = operation.entity === 'event' ? 'event' : 'custom_holiday';
      let response = null;
      try {
        response = await request(
          operation.method === 'create'
            ? route
            : `${route}/${encodeURIComponent(targetId)}`,
          {
            method: operation.method === 'create' ? 'POST' : operation.method === 'update' ? 'PUT' : 'DELETE',
            ...(operation.method !== 'delete'
              ? { body: JSON.stringify(operation.payload) }
              : {}),
          },
        );
      } catch (error) {
        if (!(operation.method === 'delete' && error.status === 404)) throw error;
      }

      offlineStore.completeMutation(
        userId,
        operation,
        response?.[responseKey] || null,
      );
      updatePendingCount();
      if (operation.entity === 'event') changes.eventsChanged = true;
      else changes.customHolidaysChanged = true;
    }
    pendingChanges = offlineStore.getPendingMutations(userId).length;
    queueSyncError = false;
    return changes;
  } catch (error) {
    queueSyncError = true;
    throw error;
  } finally {
    queueSyncInProgress = false;
    notifyStatus();
  }
}

export const api = {
  setAuthToken,
  setUserId,
  getSyncStatus,
  subscribeStatus(listener) {
    statusListeners.add(listener);
    listener(getSyncStatus());
    return () => statusListeners.delete(listener);
  },
  checkHealth: () => request('/health', { skipAuth: true, healthProbe: true }),
  syncPendingMutations,
  register: (fullName, email, password) => request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ full_name: fullName, email, password }),
  }),
  login: (email, password) => request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),
  getMe: () => request('/auth/me'),
  getToday: async () => getTodayCalendarData(),
  getMonth: (year, month) => readWithFallback(
    () => request(`/calendar/month/${year}/${month}`),
    (data) => currentUserId && offlineStore.cacheMonth(currentUserId, year, month, data),
    () => {
      const cachedMonth = currentUserId
        ? offlineStore.getCachedMonth(currentUserId, year, month)
        : null;
      const cachedCustomHolidays = currentUserId
        ? offlineStore.getCachedCustomHolidays(currentUserId)
        : [];
      if (cachedMonth && cachedCustomHolidays === null) return cachedMonth;
      const customHolidays = cachedCustomHolidays || [];
      const generatedMonth = getMonthCalendarData(year, month, customHolidays);
      if (currentUserId) saveCache(() =>
        offlineStore.cacheMonth(currentUserId, year, month, generatedMonth));
      return generatedMonth;
    },
  ),
  getBahireHasab: (year) => readWithFallback(
    () => request(`/calendar/bahire-hasab/${year}`, { skipAuth: true }),
    (data) => offlineStore.setPublicCache(`bahire-${year}`, data),
    () => ({
      bahire: offlineStore.getPublicCache(`bahire-${year}`)?.bahire ||
        calculateBahireHasab(year),
    }),
  ),
  getHolidays: (year) => readWithFallback(
    () => request(`/holidays/${year}`),
    (data) => currentUserId && offlineStore.cacheHolidayYear(currentUserId, year, data),
    () => {
      const cachedYear = currentUserId
        ? offlineStore.getCachedHolidayYear(currentUserId, year)
        : null;
      const cachedCustomHolidays = currentUserId
        ? offlineStore.getCachedCustomHolidays(currentUserId)
        : [];
      if (cachedYear && cachedCustomHolidays === null) return cachedYear;
      const customHolidays = cachedCustomHolidays || [];
      const generatedYear = {
        ethYear: Number(year),
        holidays: getHolidaysForYear(year, customHolidays),
      };
      if (currentUserId) saveCache(() =>
        offlineStore.cacheHolidayYear(currentUserId, year, generatedYear));
      return generatedYear;
    },
  ),
  getEvents: (year, month) => readWithFallback(
    () => request(
      year !== undefined && month !== undefined
        ? `/events?eth_year=${year}&eth_month=${month}`
        : '/events',
    ),
    (data) => currentUserId && offlineStore.cacheEvents(currentUserId, data.events, {
      ...(year !== undefined && month !== undefined ? { year, month } : { all: true }),
    }),
    () => currentUserId
      ? offlineStore.getCachedEvents(currentUserId, {
        ...(year !== undefined && month !== undefined ? { year, month } : { all: true }),
      })
      : null,
  ).then((data) => data && Array.isArray(data) ? { events: data } : data),
  getUpcomingEvents: (from) => readWithFallback(
    () => request(`/events/upcoming?from=${encodeURIComponent(from)}`),
    (data) => currentUserId && offlineStore.cacheEvents(currentUserId, data.events, {
      upcomingFrom: from,
    }),
    () => currentUserId
      ? offlineStore.getCachedEvents(currentUserId, { upcomingFrom: from })
      : null,
  ).then((data) => data && Array.isArray(data) ? { events: data } : data),
  getEvent: (id) => request(`/events/${id}`),
  convertToEthiopian: (date) => readWithFallback(
    () => request(`/calendar/convert?type=toEth&date=${encodeURIComponent(date)}`, { skipAuth: true }),
    () => {},
    () => ({ gregorian: date, ethiopian: toEthiopian(...date.split('-').map(Number)) }),
  ),
  convertToGregorian: ({ year, month, day }) => readWithFallback(
    () => request(`/calendar/convert?type=toGreg&year=${year}&month=${month}&day=${day}`, { skipAuth: true }),
    () => {},
    () => ({
      ethiopian: { year: Number(year), month: Number(month), day: Number(day) },
      gregorian: toGregorian(year, month, day),
    }),
  ).then((result) => ({
    ...result,
    gregorian: normalizeGregorianDate(result.gregorian),
  })),
  createEvent: (event, localFields = {}) => mutate(
    'event', 'create', null, event, localFields, '/events', 'event',
  ),
  updateEvent: (id, event, localFields = {}) => mutate(
    'event', 'update', id, event, localFields, `/events/${encodeURIComponent(id)}`, 'event',
  ),
  deleteEvent: (id) => mutate(
    'event', 'delete', id, {}, {}, `/events/${encodeURIComponent(id)}`, 'event',
  ),
  getCustomHolidays: () => readWithFallback(
    () => request('/custom-holidays'),
    (data) => currentUserId && offlineStore.cacheCustomHolidays(currentUserId, data.custom_holidays),
    () => {
      const holidays = currentUserId
        ? offlineStore.getCachedCustomHolidays(currentUserId)
        : null;
      return holidays === null ? null : { custom_holidays: holidays };
    },
  ),
  createCustomHoliday: (holiday) => mutate(
    'customHoliday', 'create', null, holiday, {}, '/custom-holidays', 'custom_holiday',
  ),
  updateCustomHoliday: (id, holiday) => mutate(
    'customHoliday', 'update', id, holiday, {}, `/custom-holidays/${encodeURIComponent(id)}`, 'custom_holiday',
  ),
  deleteCustomHoliday: (id) => mutate(
    'customHoliday', 'delete', id, {}, {}, `/custom-holidays/${encodeURIComponent(id)}`, 'custom_holiday',
  ),
};
