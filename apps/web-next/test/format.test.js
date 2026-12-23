// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { utcOffset } from '../src/lib/format.js';

test('the difference to UTC follows summer time and half hours', () => {
  const winter = new Date('2026-12-23T12:00:00Z');
  assert.equal(utcOffset('Europe/Berlin', winter), 'UTC+1');
  assert.equal(utcOffset('Europe/Berlin', new Date('2026-07-01T12:00:00Z')), 'UTC+2');
  assert.equal(utcOffset('Asia/Kolkata', winter), 'UTC+5:30');
  assert.equal(utcOffset('America/New_York', winter), 'UTC-5');
  assert.equal(utcOffset('UTC', winter), 'UTC+0');
});
