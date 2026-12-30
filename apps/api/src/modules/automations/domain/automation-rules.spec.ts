// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  AUTOMATION_TEMPLATES,
  automationApplies,
  type AutomationDefinition,
  type AutomationDocumentFacts,
  automationFromTemplate,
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
      parseAutomationDefinition({ ...def({}), actions: [{ id: 'explode', value: null }] })
    ).toThrow();
  });
});

describe('events and actions of an extension', () => {
  const extended: AutomationReferences = {
    ...refs,
    extension: {
      events: [{ id: 'x:ended', name: 'Frist endet' }],
      actions: [{ id: 'x:keep', name: 'Behalten', valueType: 'number' }],
    },
  };
  const ended = (days: number | null, day: string) =>
    automationApplies(
      { ...EMPTY_AUTOMATION, events: [{ id: 'x:ended', days }] },
      { ...doc, extensionDates: { 'x:ended': day } },
      TODAY
    );

  it('happen on their day or the given number of days later', () => {
    expect(ended(null, TODAY)).toBe(true);
    expect(ended(null, '2020-01-01')).toBe(true);
    expect(ended(null, '2026-12-23')).toBe(false);
    expect(ended(30, '2026-11-22')).toBe(true);
    expect(ended(30, '2026-11-23')).toBe(false);
    expect(
      automationApplies({ ...EMPTY_AUTOMATION, events: [{ id: 'x:ended' }] }, doc, TODAY)
    ).toBe(false);
  });

  it('need the extension', () => {
    const def = parseAutomationDefinition({
      ...EMPTY_AUTOMATION,
      events: [{ id: 'x:ended' }],
      actions: [{ id: 'x:keep', value: 2 }],
    });
    expect(automationProblem(def, extended)).toBeNull();
    expect(automationProblem(def, refs)).toContain('gibt');
    expect(automationProblem({ ...def, events: [{ id: 'read' }] }, refs)).toContain('gibt es');
    expect(() =>
      parseAutomationDefinition({ ...EMPTY_AUTOMATION, events: [{ id: 'x:A b' }] })
    ).toThrow();
  });

  it('can ask for more than one value, some of them optional', () => {
    const people = [{ id: 'user:anna', name: 'Anna' }];
    const fields = [
      { key: 'who', name: 'Freigabe', required: true, options: people },
      { key: 'deputy', name: 'Vertretung', required: false, options: people },
    ];
    const asking: AutomationReferences = {
      ...refs,
      extension: { events: [], actions: [{ id: 'x:ok', name: 'OK', valueType: null, fields }] },
    };
    const problem = (options?: Record<string, string>) =>
      automationProblem(
        parseAutomationDefinition({
          ...EMPTY_AUTOMATION,
          events: [{ id: 'read' }],
          actions: [{ id: 'x:ok', options }],
        }),
        asking
      );
    expect(problem()).toBe('Dann: Bitte „Freigabe“ wählen.');
    expect(problem({ who: 'user:anna' })).toBeNull();
    expect(problem({ who: 'user:anna', deputy: 'user:gone' })).toContain('Vertretung');
  });

  it('are the only reason to delete without asking, as the last step', () => {
    const remove = { id: 'delete', value: null } as const;
    const def = { ...EMPTY_AUTOMATION, events: [{ id: 'x:ended' as const }], actions: [remove] };
    expect(automationProblem(def, extended)).toBeNull();
    for (const events of [
      [{ id: 'read' as const }],
      [{ id: 'x:ended' as const }, { id: 'read' as const }],
    ]) {
      expect(automationProblem({ ...def, events }, extended)).toContain('ohne Rückfrage');
    }
    const more = [remove, { id: 'x:keep' as const, value: 1 }];
    expect(automationProblem({ ...def, actions: more }, extended)).toContain('nichts mehr folgen');
  });
});

describe('templates', () => {
  it('replace the steps of a copy and keep its values', () => {
    const [template] = AUTOMATION_TEMPLATES;
    const mine = {
      ...EMPTY_AUTOMATION,
      parameters: [{ id: 'days', name: 'Umbenannt', type: 'number' as const, value: 14 }],
    };
    const next = automationFromTemplate(template, mine);
    expect(next.parameters).toEqual([{ ...template.definition.parameters[0], value: 14 }]);
    expect(next.question).toEqual(template.definition.question);
  });
});
