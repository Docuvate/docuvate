// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { AutomationDefinition } from './automations.js';

/**
 * Ready-made automations, shown in the marketplace of the app and on docuvate.de. They are ordinary
 * definitions: a person adopts a copy, which belongs to the workspace and keeps a reference to the
 * template. Raise `version` with every change of the definition, so copies can take it over.
 */
export interface AutomationTemplate {
  id: string;
  name: string;
  icon: string;
  category: string;
  desc: string;
  version: number;
  definition: AutomationDefinition;
}

const de = (text: string, en: string) => ({ de: text, en });
const none = { id: 'none', value: null } as const;
const base: AutomationDefinition = {
  parameters: [],
  events: [],
  mode: 'all',
  conditions: [],
  actions: [],
  question: null,
};

export const AUTOMATION_TEMPLATES: readonly AutomationTemplate[] = [
  {
    id: 'notice',
    name: 'Kündigungsfristen',
    icon: 'calendar-clock',
    category: 'Fristen',
    desc: 'Erinnert rechtzeitig vor dem letzten Kündigungstag und fragt, was mit dem Vertrag passieren soll.',
    version: 1,
    definition: {
      ...base,
      parameters: [{ id: 'days', name: 'Tage vorher', type: 'number', value: 60 }],
      events: [{ id: 'near', role: 'notice_deadline', days: 'p:days' }],
      actions: [{ id: 'mail', value: null }],
      question: {
        text: de(
          '„{Dokument}“ ist bald nicht mehr kündbar. Was möchten Sie tun?',
          'The notice period of “{Dokument}” ends soon. What would you like to do?'
        ),
        answers: [
          { id: 'open', value: null, label: de('Vertrag ansehen', 'View contract') },
          { ...none, label: de('Weiterlaufen lassen', 'Let it run') },
        ],
      },
    },
  },
  {
    id: 'due',
    name: 'Rechnungen vor Fälligkeit',
    icon: 'bell',
    category: 'Fristen',
    desc: 'Schickt Ihnen ein paar Tage vor der Fälligkeit eine E-Mail.',
    version: 1,
    definition: {
      ...base,
      parameters: [{ id: 'days', name: 'Tage vorher', type: 'number', value: 5 }],
      events: [{ id: 'near', role: 'due', days: 'p:days' }],
      actions: [{ id: 'mail', value: null }],
    },
  },
  {
    id: 'high',
    name: 'Hohe Beträge prüfen',
    icon: 'euro',
    category: 'Finanzen',
    desc: 'Fragt nach, wenn ein Dokument einen Betrag über Ihrer Grenze enthält.',
    version: 1,
    definition: {
      ...base,
      parameters: [
        { id: 'limit', name: 'Grenze', type: 'currency', value: { amount: 500, currency: 'EUR' } },
      ],
      events: [{ id: 'read' }],
      conditions: [{ subject: 'amount', operator: 'gt', value: 'p:limit' }],
      question: {
        text: de(
          '„{Dokument}“ kostet {Betrag}. Ist das in Ordnung?',
          '“{Dokument}” costs {Betrag}. Is that okay?'
        ),
        answers: [
          { ...none, label: de('Ja, in Ordnung', 'Yes, that is fine') },
          { id: 'open', value: null, label: de('Dokument ansehen', 'View document') },
        ],
      },
    },
  },
  {
    id: 'file',
    name: 'Nach Dokumentart ablegen',
    icon: 'folder',
    category: 'Ordnung',
    desc: 'Verschiebt jedes neue Dokument einer Art in den passenden Ordner.',
    version: 1,
    definition: {
      ...base,
      parameters: [
        { id: 'kind', name: 'Dokumentart', type: 'schema', value: null },
        { id: 'target', name: 'Zielordner', type: 'folder', value: null },
      ],
      events: [{ id: 'read' }],
      conditions: [
        { subject: 'schema', operator: 'is', value: 'p:kind' },
        { subject: 'folder', operator: 'none', value: null },
      ],
      actions: [{ id: 'folder', value: 'p:target' }],
    },
  },
  {
    id: 'publish',
    name: 'Geklärtes veröffentlichen',
    icon: 'list-checks',
    category: 'Daten',
    desc: 'Hält eine Fassung fest, sobald alle Angaben eines Dokuments geklärt sind.',
    version: 1,
    definition: {
      ...base,
      events: [{ id: 'settled' }],
      actions: [{ id: 'publish', value: null }],
    },
  },
  {
    id: 'handover',
    name: 'Belege weitergeben',
    icon: 'send',
    category: 'Finanzen',
    desc: 'Übergibt geklärte Dokumente einer Art an einen Konnektor, zum Beispiel für die Steuerberatung.',
    version: 1,
    definition: {
      ...base,
      parameters: [
        { id: 'kind', name: 'Dokumentart', type: 'schema', value: null },
        { id: 'to', name: 'Konnektor', type: 'connector', value: null },
      ],
      events: [{ id: 'settled' }],
      conditions: [{ subject: 'schema', operator: 'is', value: 'p:kind' }],
      actions: [{ id: 'send', value: 'p:to', payload: 'file' }],
    },
  },
];

/** The definition of the template with the parameter values the copy already has. */
export function automationFromTemplate(
  template: AutomationTemplate,
  mine: AutomationDefinition
): AutomationDefinition {
  return {
    ...template.definition,
    parameters: template.definition.parameters.map((p) => {
      const own = mine.parameters.find((x) => x.id === p.id && x.type === p.type);
      return own ? { ...p, value: own.value } : p;
    }),
  };
}
