import assert from 'node:assert/strict';
import test from 'node:test';
import { createOfflineStore } from '../src/services/offlineStore.js';

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}

test('keeps cached private calendar data isolated by account', () => {
  const store = createOfflineStore(createMemoryStorage());
  const event = { id: 1, title: 'Family day', eth_year: 2019, eth_month: 4 };

  store.cacheEvents(11, [event], { year: 2019, month: 4 });

  assert.deepEqual(store.getCachedEvents(11, { year: 2019, month: 4 }), [event]);
  assert.equal(store.getCachedEvents(12, { year: 2019, month: 4 }), null);
});

test('replays local event updates and deletes against the ID assigned on sync', () => {
  const store = createOfflineStore(createMemoryStorage());
  const localEvent = store.enqueueMutation(11, 'event', 'create', null, {
    title: 'Family day',
    eth_year: 2019,
    eth_month: 4,
    eth_day: 2,
  }, { gregorian_date: '2026-12-16' });
  const create = store.getPendingMutations(11)[0];

  store.enqueueMutation(11, 'event', 'update', localEvent.id, { title: 'Updated day' });
  const update = store.getPendingMutations(11)[1];
  store.completeMutation(11, create, { id: 42, title: 'Family day' });

  assert.equal(store.resolveMutationId(11, update), 42);
  assert.equal(store.getUserState(11).events[0].title, 'Updated day');

  store.completeMutation(11, update, { id: 42, title: 'Updated day' });
  store.enqueueMutation(11, 'event', 'delete', localEvent.id);
  const deletion = store.getPendingMutations(11)[0];
  assert.equal(store.resolveMutationId(11, deletion), 42);
  store.completeMutation(11, deletion, null);

  assert.deepEqual(store.getUserState(11).events, []);
  assert.deepEqual(store.getPendingMutations(11), []);
});

test('persists custom holiday changes and user profile for the matching token', () => {
  const store = createOfflineStore(createMemoryStorage());
  const profile = { id: 11, full_name: 'Calendar User' };
  const holiday = store.enqueueMutation(11, 'customHoliday', 'create', null, {
    name_am: 'የቤተሰብ ቀን',
    name_en: 'Family day',
    eth_month: 4,
    eth_day: 2,
  });

  store.cacheUser('token-1', profile);

  assert.equal(store.getCachedUser('token-1').id, 11);
  assert.equal(store.getCachedUser('token-2'), null);
  assert.equal(store.getCachedCustomHolidays(11)[0].id, holiday.id);
});
