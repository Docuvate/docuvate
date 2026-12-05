// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { TagDto } from '@docuvate/contracts';
import { describe, expect, it } from 'vitest';

import { aspectNeedsWork, openAspectItems, structuringAspects } from './structuringAspects';

type AspectDoc = Parameters<typeof structuringAspects>[0];

const inbox: TagDto = { id: 'inbox', name: 'Posteingang', isInbox: true };
const invoice: TagDto = { id: 'invoice', name: 'Rechnung', isInbox: false };

function doc(patch: Partial<AspectDoc> = {}): AspectDoc {
  return {
    status: 'ready',
    tags: [invoice],
    tagSuggestions: [],
    layoutIrAvailable: true,
    extraction: { text: 'Beispiel', fields: [], blocks: [], layoutIrAvailable: true },
    ...patch,
  };
}

function states(d: AspectDoc, evidence?: Parameters<typeof structuringAspects>[1]) {
  return Object.fromEntries(structuringAspects(d, evidence).map((s) => [s.aspect, s.state]));
}

describe('structuringAspects', () => {
  it('reports technical processing for every Struktur aspect', () => {
    expect(states(doc({ status: 'queued' }))).toEqual({
      text: 'pending',
      image: 'pending',
      table: 'pending',
      layout: 'pending',
      fields: 'pending',
    });
    expect(states(doc({ status: 'failed', tags: [inbox] }))).toMatchObject({
      text: 'failed',
      image: 'pending',
      table: 'pending',
      layout: 'pending',
      fields: 'pending',
    });
    // Bild stays unavailable (hidden) once ready until image regions ship.
  });

  it('never claims text is confirmed and flags empty text', () => {
    expect(states(doc()).text).toBe('no_open_items');
    expect(
      states(doc({ extraction: { text: ' ', fields: [], blocks: [], layoutIrAvailable: true } }))
        .text
    ).toBe('open');
    expect(states(doc({ extraction: undefined })).text).toBe('unknown');
  });

  it('hides Bild and shows Tabelle once layout IR exists', () => {
    expect(states(doc()).image).toBe('unavailable');
    expect(states(doc()).table).toBe('no_open_items');
    expect(states(doc({ layoutIrAvailable: false, extraction: undefined })).table).toBe(
      'unavailable'
    );
  });

  it('distinguishes missing layout from unknown', () => {
    expect(states(doc({ layoutIrAvailable: false, extraction: undefined })).layout).toBe(
      'unavailable'
    );
    expect(states(doc({ layoutIrAvailable: undefined, extraction: undefined })).layout).toBe(
      'unknown'
    );
  });

  it('fields: open until a person confirmed every value; unknown without evidence', () => {
    expect(states(doc()).fields).toBe('unknown');
    const open = structuringAspects(doc(), {
      fields: [{ value: 'a', userConfirmed: true }, { value: 'b' }],
      suggestions: [{ key: 'iban', value: 'DE00' }],
    });
    expect(open.find((s) => s.aspect === 'fields')).toEqual({
      aspect: 'fields',
      state: 'open',
      open: 2,
    });
    expect(openAspectItems(open)).toBe(2);
    expect(
      states(doc(), { fields: [{ value: 'a', userConfirmed: true }], suggestions: [] }).fields
    ).toBe('confirmed');
    expect(states(doc(), { fields: [], suggestions: [] }).fields).toBe('no_open_items');
  });

  it('excludes a rejected review row from the open count and keeps a different field', () => {
    const open = structuringAspects(doc(), {
      fields: [
        { key: 'vendor', value: 'ACME', userConfirmed: false },
        { key: 'absender', value: 'ACME', userConfirmed: false },
      ],
      suggestions: [],
      rejects: [{ fieldKey: 'global:vendor', valueNormalized: 'acme' }],
    });
    expect(open.find((s) => s.aspect === 'fields')).toEqual({
      aspect: 'fields',
      state: 'open',
      open: 1,
    });
  });

  it('marks failed and open aspects as needing work', () => {
    const statuses = structuringAspects(doc({ status: 'failed' }), {
      fields: [{ key: 'a', value: '', userConfirmed: false }],
      suggestions: [],
    });
    expect(statuses.filter(aspectNeedsWork).map((s) => s.aspect)).toEqual(['text']);
  });
});
