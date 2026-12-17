const STORAGE_PREFIX = 'melkam-offline-v1';
const PROFILE_KEY = 'melkam-cached-user-v1';
const PUBLIC_PREFIX = 'melkam-offline-public-v1';

function emptyUserState() {
  return {
    events: [],
    customHolidays: [],
    eventMonths: {},
    allEventsCached: false,
    upcomingEventsCached: false,
    customHolidaysCached: false,
    months: {},
    holidayYears: {},
    pending: [],
    idMappings: {},
  };
}

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function dateKey(year, month) {
  return `${Number(year)}-${Number(month)}`;
}

function mergeById(items, nextItems) {
  const merged = new Map(items.map((item) => [String(item.id), item]));
  nextItems.forEach((item) => merged.set(String(item.id), item));
  return [...merged.values()];
}

function mergePendingRecords(state, entity, incoming) {
  const collection = entity === 'event' ? 'events' : 'customHolidays';
  const merged = new Map(incoming.map((item) => [String(item.id), item]));
  state.pending
    .filter((operation) => operation.entity === entity)
    .forEach((operation) => {
      const localId = operation.targetId;
      const serverId = state.idMappings[localId] || localId;
      if (operation.method === 'delete') {
        merged.delete(String(localId));
        merged.delete(String(serverId));
        return;
      }
      const localRecord = state[collection].find((item) =>
        String(item.id) === String(localId) ||
        String(item.id) === String(serverId));
      if (localRecord) {
        merged.set(String(serverId), { ...merged.get(String(serverId)), ...localRecord, id: serverId });
      }
    });
  return [...merged.values()];
}

export function createOfflineStore(storageOverride) {
  const getStorage = () => {
    const storage = storageOverride || globalThis.localStorage;
    if (!storage) throw new Error('Local storage is unavailable');
    return storage;
  };

  const readJson = (key, fallback) => {
    const raw = getStorage().getItem(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (error) {
      throw new Error(`Could not read offline calendar data (${key}): ${error.message}`);
    }
  };

  const writeJson = (key, value) => getStorage().setItem(key, JSON.stringify(value));
  const userKey = (userId) => `${STORAGE_PREFIX}:${encodeURIComponent(String(userId))}`;

  const readUserState = (userId) => {
    if (userId == null || userId === '') throw new Error('An account is required for offline data');
    const state = readJson(userKey(userId), emptyUserState());
    return { ...emptyUserState(), ...state };
  };

  const writeUserState = (userId, state) => writeJson(userKey(userId), state);

  return {
    getCachedUser(token) {
      const cached = readJson(PROFILE_KEY, null);
      return token && cached?.token === token ? cached.user : null;
    },
    cacheUser(token, user) {
      if (!token || !user?.id) return;
      writeJson(PROFILE_KEY, { token, user });
    },
    clearCachedUser() {
      getStorage().removeItem(PROFILE_KEY);
    },
    getUserState(userId) {
      return readUserState(userId);
    },
    cacheEvents(userId, events, scope = {}) {
      const state = readUserState(userId);
      if (scope.all) {
        state.events = mergePendingRecords(state, 'event', events);
        state.allEventsCached = true;
      } else if (scope.year !== undefined && scope.month !== undefined) {
        const key = dateKey(scope.year, scope.month);
        state.events = mergePendingRecords(state, 'event', [
          ...state.events.filter((event) =>
            Number(event.eth_year) !== Number(scope.year) ||
            Number(event.eth_month) !== Number(scope.month)),
          ...events,
        ]);
        state.eventMonths[key] = true;
      } else if (scope.upcomingFrom) {
        state.events = mergePendingRecords(state, 'event', mergeById(
          state.events.filter((event) =>
            String(event.gregorian_date).slice(0, 10) < scope.upcomingFrom),
          events,
        ));
        state.upcomingEventsCached = true;
      }
      writeUserState(userId, state);
    },
    getCachedEvents(userId, scope = {}) {
      const state = readUserState(userId);
      if (scope.all) return state.allEventsCached ? state.events : null;
      if (scope.year !== undefined && scope.month !== undefined) {
        const matchingEvents = state.events.filter((event) =>
          Number(event.eth_year) === Number(scope.year) &&
          Number(event.eth_month) === Number(scope.month));
        if (!state.eventMonths[dateKey(scope.year, scope.month)] && !matchingEvents.length) return null;
        return matchingEvents;
      }
      if (scope.upcomingFrom) {
        if (!state.upcomingEventsCached) return null;
        return state.events.filter((event) =>
          String(event.gregorian_date).slice(0, 10) >= scope.upcomingFrom);
      }
      return state.events;
    },
    cacheCustomHolidays(userId, holidays) {
      const state = readUserState(userId);
      state.customHolidays = mergePendingRecords(state, 'customHoliday', holidays);
      state.customHolidaysCached = true;
      writeUserState(userId, state);
    },
    getCachedCustomHolidays(userId) {
      const state = readUserState(userId);
      return state.customHolidaysCached ? state.customHolidays : null;
    },
    cacheMonth(userId, year, month, data) {
      const state = readUserState(userId);
      state.months[dateKey(year, month)] = data;
      writeUserState(userId, state);
    },
    getCachedMonth(userId, year, month) {
      return readUserState(userId).months[dateKey(year, month)] || null;
    },
    cacheHolidayYear(userId, year, data) {
      const state = readUserState(userId);
      state.holidayYears[String(year)] = data;
      writeUserState(userId, state);
    },
    getCachedHolidayYear(userId, year) {
      return readUserState(userId).holidayYears[String(year)] || null;
    },
    enqueueMutation(userId, entity, method, id, payload = {}, localFields = {}) {
      const state = readUserState(userId);
      const collection = entity === 'event' ? 'events' : 'customHolidays';
      const items = state[collection];
      const localId = id || `offline-${entity}-${makeId()}`;
      const index = items.findIndex((item) => String(item.id) === String(localId));
      let record = null;

      if (method === 'delete') {
        if (index >= 0) items.splice(index, 1);
      } else if (method === 'create') {
        record = { ...payload, ...localFields, id: localId };
        items.push(record);
      } else {
        if (index < 0 && entity === 'event' && !localFields.gregorian_date) {
          throw new Error('This event is not available locally to update while offline');
        }
        record = {
          ...(index >= 0 ? items[index] : {}),
          ...payload,
          ...localFields,
          id: localId,
        };
        if (index >= 0) items[index] = record;
        else items.push(record);
      }

      state.pending.push({
        id: makeId(),
        entity,
        method,
        targetId: localId,
        payload: { ...payload },
      });
      if (entity === 'event') state.upcomingEventsCached = true;
      if (entity === 'customHoliday') state.customHolidaysCached = true;
      writeUserState(userId, state);
      return record;
    },
    commitServerMutation(userId, entity, method, id, serverRecord) {
      const state = readUserState(userId);
      const collection = entity === 'event' ? 'events' : 'customHolidays';
      const normalizedId = String(id ?? serverRecord?.id);
      const index = state[collection].findIndex((item) => String(item.id) === normalizedId);

      if (method === 'delete') {
        state[collection] = state[collection].filter((item) => String(item.id) !== normalizedId);
      } else if (method === 'create' && serverRecord) {
        state[collection] = mergeById(state[collection], [serverRecord]);
      } else if (method === 'update' && serverRecord) {
        if (index >= 0) state[collection][index] = serverRecord;
        else state[collection].push(serverRecord);
      }

      if (entity === 'customHoliday') state.customHolidaysCached = true;
      writeUserState(userId, state);
    },
    getPendingMutations(userId) {
      return readUserState(userId).pending;
    },
    completeMutation(userId, operation, serverRecord) {
      const state = readUserState(userId);
      state.pending = state.pending.filter((item) => item.id !== operation.id);
      const collection = operation.entity === 'event' ? 'events' : 'customHolidays';
      const targetId = state.idMappings[operation.targetId] || operation.targetId;

      if (operation.method === 'create' && serverRecord) {
        const serverId = serverRecord.id;
        state.idMappings[operation.targetId] = serverId;
        const index = state[collection].findIndex((item) =>
          String(item.id) === String(operation.targetId));
        if (index >= 0) {
          state[collection][index] = {
            ...serverRecord,
            ...state[collection][index],
            id: serverId,
          };
        } else {
          state[collection].push(serverRecord);
        }
      } else if (operation.method === 'update' && serverRecord) {
        const index = state[collection].findIndex((item) =>
          String(item.id) === String(targetId));
        if (index >= 0) state[collection][index] = serverRecord;
      } else if (operation.method === 'delete') {
        state[collection] = state[collection].filter((item) =>
          String(item.id) !== String(targetId) &&
          String(item.id) !== String(operation.targetId));
      }
      writeUserState(userId, state);
    },
    resolveMutationId(userId, operation) {
      const state = readUserState(userId);
      return state.idMappings[operation.targetId] || operation.targetId;
    },
    getPublicCache(key) {
      return readJson(`${PUBLIC_PREFIX}:${key}`, null);
    },
    setPublicCache(key, value) {
      writeJson(`${PUBLIC_PREFIX}:${key}`, value);
    },
  };
}

export const offlineStore = createOfflineStore();
