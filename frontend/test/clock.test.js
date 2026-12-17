import test from 'node:test';
import assert from 'node:assert/strict';
import { getEthiopianClockParts } from '../src/utils/clock.js';

test('uses Ethiopian daytime hours beginning at 06:00 local time', () => {
  assert.deepEqual(getEthiopianClockParts(new Date('2026-01-01T03:04:05Z')), {
    hour: 12,
    minute: 4,
    second: 5,
    period: 'daytime',
  });
  assert.deepEqual(getEthiopianClockParts(new Date('2026-01-01T14:45:33Z')), {
    hour: 11,
    minute: 45,
    second: 33,
    period: 'daytime',
  });
});

test('switches to Ethiopian nighttime at 18:00 and maps midnight to hour six', () => {
  assert.deepEqual(getEthiopianClockParts(new Date('2026-01-01T15:00:00Z')), {
    hour: 12,
    minute: 0,
    second: 0,
    period: 'nighttime',
  });
  assert.deepEqual(getEthiopianClockParts(new Date('2026-01-01T21:00:00Z')), {
    hour: 6,
    minute: 0,
    second: 0,
    period: 'nighttime',
  });
});
