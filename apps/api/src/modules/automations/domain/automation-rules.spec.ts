// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  automationApplies,
  type AutomationDefinition,
  type AutomationDocumentFacts,
  automationProblem,
  type AutomationReferences,
  EMPTY_AUTOMATION,
  fillAutomationText,
} from '@docuvate/contracts';
import { describe, expect, it } from 'vitest';

import { parseAutomationDefinition } from './automation-definition.js';

const TODAY = '2026-12-22';
const field = { confirmed: true, currency: null, numeric: null, date: null, role: null };
const doc: AutomationDocumentFacts = {
  id: 'd1',
  title: 'Mobilfunk Beispiel',
  schemaId: 's1',
  schemaName: 'Vertrag',
  folderId: null,
  labelIds: ['l1'],
  settled: true,
  fields: [
    {
      ...field,
      key: 'kuendbar_bis',
      label: 'Kündbar bis',
      type: 'date',
      text: '31.01.2027',
      date: '2027-01-31',
      role: 'notice_deadline',
    },
    {
      ...field,
      key: 'betrag',
      label: 'Betrag',
      type: 'currency',
      text: '29,99 EUR',
      numeric: 29.99,
      currency: 'EUR',
      role: 'payable',
    },
    { ...field, key: 'partner', label: 'Partner', type: 'text', text: 'Beispiel GmbH' },
  ],
};
const refs: AutomationReferences = {
  schemas: [
    {
      id: 's1',
      name: 'Vertrag',
      fields: [
        { key: 'kuendbar_bis', label: 'Kündbar bis', type: 'date' },
        { key: 'betrag', label: 'Betrag', type: 'currency' },
        { key: 'partner', label: 'Partner', type: 'text' },
      ],
    },
  ],
  folders: [{ id: 'f1', name: 'Wohnung' }],
  labels: [{ id: 'l1', name: 'Vertrag' }],
  connectors: [],
  agents: [{ id: 'a1', name: 'Helfer', enabled: false }],
};
const def = (patch: Partial<AutomationDefinition>): AutomationDefinition => ({
  ...EMPTY_AUTOMATION,
  events: [{ id: 'read' }],
  ...patch,
});
const when = (...conditions: AutomationDefinition['conditions']) => def({ conditions });

describe('automationApplies', () => {
  it('needs an event', () => {
    expect(automationApplies(def({ events: [] }), doc, TODAY)).toBe(false);
    expect(automationApplies(def({}), doc, TODAY)).toBe(true);
    const settled = def({ events: [{ id: 'settled' }] });
    expect(automationApplies(settled, doc, TODAY)).toBe(true);
    expect(automationApplies(settled, { ...doc, settled: false }, TODAY)).toBe(false);
  });

  it('fires when a date comes closer, not before and not after', () => {
    const near = (days: number) => def({ events: [{ id: 'near', role: 'notice_deadline', days }] });
    expect(automationApplies(near(40), doc, TODAY)).toBe(true);
    expect(automationApplies(near(39), doc, TODAY)).toBe(false);
    expect(automationApplies(near(40), doc, '2027-02-01')).toBe(false);
    expect(
      automationApplies(def({ events: [{ id: 'near', role: 'due', days: 90 }] }), doc, TODAY)
    ).toBe(false);
  });

  it('never compares amounts in different currencies', () => {
    const above = (amount: number, currency: string) =>
      when({ subject: 'amount', operator: 'gt', value: { amount, currency } });
    expect(automationApplies(above(20, 'EUR'), doc, TODAY)).toBe(true);
    expect(automationApplies(above(30, 'EUR'), doc, TODAY)).toBe(false);
    expect(automationApplies(above(20, 'CHF'), doc, TODAY)).toBe(false);
  });

  it('combines conditions with and / or, and reads parameters', () => {
    const conditions: AutomationDefinition['conditions'] = [
      { subject: 'label', operator: 'is', value: 'l1' },
      { subject: 'title', operator: 'has', value: 'p:t' },
    ];
    const parameters = [{ id: 't', name: 'Text', type: 'text' as const, value: 'strom' }];
    expect(automationApplies(def({ conditions, parameters }), doc, TODAY)).toBe(false);
    expect(automationApplies(def({ conditions, parameters, mode: 'any' }), doc, TODAY)).toBe(true);
  });

  it('ignores fields of another kind of document and values that are gone', () => {
    expect(
      automationApplies(
        when({ subject: 'f:s2:partner', operator: 'none', value: null }),
        doc,
        TODAY
      )
    ).toBe(false);
    expect(
      automationApplies(when({ subject: 'folder', operator: 'not', value: null }), doc, TODAY)
    ).toBe(false);
  });
});

describe('automationProblem', () => {
  it('names what is missing, deleted or switched off', () => {
    expect(automationProblem(def({}), refs)).toContain('Aktion');
    const act = (a: AutomationDefinition['actions'][number]) => def({ actions: [a] });
    expect(automationProblem(act({ id: 'folder', value: 'f1' }), refs)).toBeNull();
    expect(automationProblem(act({ id: 'folder', value: 'weg' }), refs)).toContain('nicht mehr');
    expect(automationProblem(act({ id: 'agent', value: 'a1', order: 'x' }), refs)).toContain(
      'ausgeschaltet'
    );
    expect(
      automationProblem(
        def({ question: { text: { de: 'Passt {Quatsch}?', en: '' }, answers: [] } }),
        refs
      )
    ).toContain('{Quatsch}');
  });
});

describe('fillAutomationText', () => {
  it('fills document, fields and parameters, and leaves unknown names', () => {
    expect(
      fillAutomationText('{Dokument} bis {Kündbar bis}: {Betrag} {X}', def({}), doc, refs)
    ).toBe('Mobilfunk Beispiel bis 31.01.2027: 29,99 EUR {X}');
  });
});

describe('parseAutomationDefinition', () => {
  it('drops unknown keys and refuses unknown actions', () => {
    const parsed = parseAutomationDefinition({ ...def({}), evil: 1 });
    expect(parsed).not.toHaveProperty('evil');
    expect(() =>
      parseAutomationDefinition({ ...def({}), actions: [{ id: 'delete', value: null }] })
    ).toThrow();
  });
});
