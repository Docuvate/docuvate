// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { mostAlikeFirst, pickPerField } from './alike-documents.js';

const invoice = (sender: string, item: string) =>
  `${sender} Rechnung Rechnungsnummer Datum ${item} Gesamtbetrag Bitte überweisen Sie den Betrag`;

describe('mostAlikeFirst', () => {
  it('puts papers of the same sender before newer ones of others', () => {
    const order = mostAlikeFirst(invoice('Stadtwerke Musterstadt Lindenallee', 'Strom'), [
      { id: 'newest', text: invoice('Müller Haustechnik Gartenweg', 'Heizung') },
      { id: 'newer', text: invoice('Papier Schmidt Hafenstraße', 'Ordner') },
      { id: 'same sender', text: invoice('Stadtwerke Musterstadt Lindenallee', 'Gas') },
    ]);
    expect(order[0]).toBe('same sender');
  });

  it('keeps the given order when nothing tells the documents apart', () => {
    const candidates = [
      { id: 'a', text: '' },
      { id: 'b', text: '' },
    ];
    expect(mostAlikeFirst('Rechnung', candidates)).toEqual(['a', 'b']);
    expect(mostAlikeFirst('', candidates)).toEqual(['a', 'b']);
  });

  it('is not misled by a long document that contains every word', () => {
    const words = Array.from(
      { length: 800 },
      (_, i) => `wort${'abcdefghij'[i % 10] ?? ''}${String(i)}`
    );
    const order = mostAlikeFirst(invoice('Stadtwerke Musterstadt', 'Strom'), [
      { id: 'long', text: `${words.join(' ')} ${invoice('Stadtwerke Musterstadt', 'Strom')}` },
      { id: 'same', text: invoice('Stadtwerke Musterstadt', 'Gas') },
    ]);
    expect(order[0]).toBe('same');
  });
});

describe('pickPerField', () => {
  it('takes the best documents of each field and fills up with the rest', () => {
    const rows = [
      { field: 'total', document: 'a' },
      { field: 'total', document: 'b' },
      { field: 'total', document: 'c' },
      { field: 'date', document: 'a' },
    ];
    const got = pickPerField(rows, ['c', 'b', 'a'], 2, {
      field: (r) => r.field,
      document: (r) => r.document,
    });
    expect(got).toEqual([rows[2], rows[1], rows[3]]);
  });
});
