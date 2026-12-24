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

test('doing what a step explains finishes it, other changes do not', () => {
  const was = {
    docs: [{ ...read, id: 'd1', folder: 'all' }],
    open: [{ id: 't1' }, { id: 't2' }],
    schemas: [{}],
    folders: [],
    tags: [],
    agents: [],
    route: ['x'],
  };
  const steps = Object.fromEntries(tourSteps(was).map((s) => [s.at[0], s]));
  const done = (at, change) => steps[at].done(was, { ...was, route: [steps[at].to], ...change });
  for (const at of Object.keys(steps)) if (at !== 'help') assert.equal(done(at, {}), false, at);

  assert.ok(done('data', { route: ['doc', 'd1'] }));
  assert.ok(done('import', { docs: [...was.docs, { id: 'd2' }] }));
  assert.ok(done('views', { route: ['deadlines'] }));
  assert.ok(done('columns', { route: ['folders', 'f1'] }));
  assert.ok(done('columns', { docs: [{ ...was.docs[0], folder: 'f1' }] }));
  assert.ok(!done('columns', { docs: [...was.docs, { id: 'd2', folder: 'f1' }] }));
  assert.ok(done('question', { open: [{ id: 't2' }, { id: 't3' }] }));
  assert.ok(!done('question', { open: [...was.open, { id: 't3' }] }));
  assert.ok(done('autos', { route: ['automation', 'a1'] }));
  assert.ok(done('agents', { agents: [{}] }));
  assert.ok(done('market', { tags: [{}] }));
  assert.ok(!done('market', { route: ['connectors'] }));
});
