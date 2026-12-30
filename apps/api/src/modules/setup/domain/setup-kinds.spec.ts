// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  BUILTIN_LABEL_SETS,
  BUILTIN_SCHEMA_CATALOG,
  MARKETPLACE_CATEGORIES,
} from '@docuvate/contracts';
import { describe, expect, it } from 'vitest';

import { recognize } from './kinds.js';
import model from './kinds.model.json';
import { adoptedKinds, KINDS, propose, worthOffering } from './proposal.js';

describe('recognize', () => {
  it('uses the encoder of the worker', () => {
    const constants = readFileSync(
      join(
        __dirname,
        '../../../../../worker/src/docuvate_worker/domain/representation/constants.py'
      ),
      'utf8'
    );
    const weights = /ENCODER_HF_REVISION = "(\w+)"/.exec(constants)?.[1] ?? '';
    const suffix = /ENCODER_REVISION = f"\{ENCODER_HF_REVISION\}([^"]*)"/.exec(constants)?.[1];
    expect(model.encoder, 'the model has to be trained again').toBe(weights + (suffix ?? ''));
  });

  it('knows a page, but not a letter of no known kind', () => {
    for (const { id, vector } of model.samples) {
      const bytes = Buffer.from(vector, 'base64');
      const floats = Array.from({ length: bytes.length / 4 }, (_, i) => bytes.readFloatLE(i * 4));
      expect(recognize(floats)).toBe(id);
    }
  });

  it('says nothing about a vector that says nothing', () => {
    expect(recognize([])).toBeNull();
    expect(recognize([1, 2, 3])).toBeNull();
    expect(recognize(new Array<number>(384).fill(0))).toBeNull();
  });
});

describe('propose', () => {
  it('uses the names, folders and labels of the marketplace', () => {
    const schemas = new Map(BUILTIN_SCHEMA_CATALOG.map((s) => [s.id, s]));
    const folders = new Map(MARKETPLACE_CATEGORIES.map((c) => [c.id, c.label]));
    const sets = new Map(BUILTIN_LABEL_SETS.map((s) => [s.id, s.labels.map((l) => l.name)]));
    for (const id of model.ids) if (id !== null) expect(KINDS).toHaveProperty(id);
    for (const [id, kind] of Object.entries(KINDS)) {
      if (!kind) continue;
      const schema = schemas.get(id);
      expect(schema?.name, id).toBe(kind.name);
      expect(schema && folders.get(schema.category), id).toBe(kind.folder);
      for (const [set, label] of Object.entries(kind.labels))
        expect(sets.get(set)).toContain(label);
    }
  });

  it('picks the label set that fits most documents', () => {
    const plan = propose(
      new Map([
        ['a', 'eingangsrechnung'],
        ['b', 'ausgangsrechnung'],
        ['c', 'eingangsrechnung'],
        ['d', 'lieferschein'],
        ['e', null],
      ])
    );
    expect(plan).toEqual({
      labelSet: 'buchhaltung',
      folders: ['Finanzen', 'Einkauf und Logistik'],
      schemas: [
        { id: 'eingangsrechnung', label: 'Eingangsrechnung', documentIds: ['a', 'c'] },
        { id: 'ausgangsrechnung', label: 'Ausgangsrechnung', documentIds: ['b'] },
        { id: 'lieferschein', label: 'Lieferschein', documentIds: ['d'] },
      ],
      unknown: ['e'],
    });
    expect(propose(new Map([['a', 'eingangsrechnung']])).labelSet).toBe('haushalt');
    expect(propose(new Map([['a', 'lieferschein']])).labelSet).toBeNull();
    expect(propose(new Map()).schemas).toEqual([]);
  });

  it('offers a kind without a schema once it came in twice', () => {
    const found = new Map([
      ['a', 'mietvertrag'],
      ['b', 'mietvertrag'],
      ['c', 'lebenslauf'],
      ['d', 'vertrag'],
      ['e', 'vertrag'],
      ['f', null],
      ['g', null],
    ]);
    const offered = worthOffering(found, new Map([['vertrag', null]]), new Set(found.keys()));
    expect([...offered.keys()]).toEqual(['a', 'b']);
    expect(worthOffering(new Map(), new Map(), new Set()).size).toBe(0);
  });

  it('offers every document in the inbox that fits a schema with a label', () => {
    const found = new Map([
      ['a', 'eingangsrechnung'],
      ['filed without a label', 'eingangsrechnung'],
      ['b', 'lebenslauf'],
    ]);
    const adopted = new Map([['eingangsrechnung', 'Rechnung']]);
    expect([...worthOffering(found, adopted, new Set(['a', 'b'])).keys()]).toEqual(['a']);
  });

  it('keeps the label of an adopted schema and adds nothing around it', () => {
    const adopted = new Map([['eingangsrechnung', 'Meine Rechnungen']]);
    expect(propose(new Map([['a', 'eingangsrechnung']]), adopted)).toEqual({
      labelSet: null,
      folders: [],
      schemas: [{ id: 'eingangsrechnung', label: 'Meine Rechnungen', documentIds: ['a'] }],
      unknown: [],
    });
  });

  it('brings no label set for one more kind, whose label must not lead to another schema', () => {
    const adopted = new Map([['eingangsrechnung', 'Rechnung']]);
    const plan = propose(new Map([['a', 'handwerkerrechnung']]), adopted);
    expect(plan.labelSet).toBeNull();
    expect(plan.schemas[0]?.label).toBe('Handwerkerrechnung');
  });

  it('takes the first schema for a label and the first label for a schema', () => {
    const adopted = adoptedKinds([
      { id: 'a', label: null },
      { id: 'a', label: 'X' },
      { id: 'b', label: 'X' },
    ]);
    expect([...adopted]).toEqual([
      ['a', 'X'],
      ['b', null],
    ]);
  });
});
