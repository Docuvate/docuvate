// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hintAfterTour, tourOffer, tourSteps } from '../src/state/tour.js';

const places = (S) => tourSteps(S).map((s) => s.at[0]);
const read = { state: 'ready', schema: 's1' };

test('until something is read there is a short tour; the set-up is part of it while it is open', () => {
  assert.deepEqual(places({ docs: [], open: [], schemas: [] }), ['setup', 'import', 'help']);
  const S = { docs: [{ state: 'queued' }], open: [], schemas: [{}] };
  assert.deepEqual(places(S), ['import', 'help']);
});

test('with a read document the full tour shows only pages that have something to show', () => {
  const full = places({ docs: [read], open: [{}], schemas: [{}] });
  assert.ok(full.includes('data') && full.includes('question') && !full.includes('setup'));
  const quiet = places({ docs: [{ state: 'review', schema: null }], open: [], schemas: [] });
  assert.ok(!quiet.includes('data') && !quiet.includes('question') && quiet.includes('columns'));
  assert.equal(quiet[0], 'setup');
});

test('after the short tour the full one is offered once, when the first document has been read', () => {
  const empty = { docs: [], open: [], hint: true };
  assert.equal(tourOffer(empty), 'Neu hier?');
  assert.equal(hintAfterTour(empty), 'more');
  assert.equal(tourOffer({ ...empty, hint: 'more' }), null);
  const S = { docs: [read], open: [], hint: 'more' };
  assert.equal(tourOffer(S), 'Ihr erstes Dokument ist gelesen.');
  assert.equal(hintAfterTour(S), false);
  assert.equal(tourOffer({ ...S, hint: false }), null);
});
