// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* The guided tour: a short one for an empty archive, the full one once a document has been read. */
import { isRead } from './model.js';

/**
 * `at`: the places a step points to; the first visible one wins (on phones that is the menu).
 * `first`: shown while nothing has been read yet; the other steps would explain empty pages.
 */
const TOUR = [
  {
    to: 'overview',
    at: ['setup'],
    first: true,
    needs: 'setup',
    t: 'Sagen Sie zuerst, wessen Dokumente das sind',
    b: 'Docuvate legt dann passende Ordner, Schemas und Labels an. Sie können alles später ändern.',
  },
  {
    to: 'overview',
    at: ['data'],
    needs: 'data',
    t: 'Hier sehen Sie, was wann ansteht',
    b: 'Jede Zeile ist eine Dokumentart. Kästchen sind Zahlungen, Balken sind Laufzeiten. Ein Klick öffnet das Dokument.',
  },
  {
    to: 'overview',
    at: ['import', 'menu'],
    first: true,
    t: 'Neue Dokumente kommen über „Importieren“',
    b: 'Oder Sie ziehen Dateien einfach ins Fenster. Docuvate liest sie im Hintergrund, Sie können weiterarbeiten.',
  },
  {
    to: 'documents',
    at: ['views'],
    t: 'Vier Ansichten, dieselben Dokumente',
    b: 'Als Liste, in Ordnern, als Tabelle mit den gelesenen Daten oder als Kalender mit Zahlungen und Fristen.',
  },
  {
    to: 'folders',
    at: ['columns'],
    t: 'Ordner blättern Sie in Spalten durch',
    b: 'Klicken Sie einen Ordner an, dann öffnet sich rechts sein Inhalt. Dokumente verschieben Sie, indem Sie sie auf einen Ordner ziehen.',
  },
  {
    to: 'tasks',
    at: ['question'],
    needs: 'tasks',
    t: 'Aufgaben: Hier entscheiden Sie',
    b: 'Links steht, was zuerst dran ist. In der Mitte sehen Sie die Stelle im Dokument, rechts antworten Sie mit einem Klick.',
  },
  {
    to: 'overview',
    at: ['autos', 'menu'],
    section: 'automations',
    t: 'Automationen nehmen Ihnen Arbeit ab',
    b: 'Zum Beispiel an Kündigungsfristen denken. Die Zahl daneben zeigt, wo eine Automation eine Antwort von Ihnen braucht.',
  },
  {
    to: 'agents',
    at: ['agents'],
    t: 'Agenten erledigen mehrere Schritte',
    b: 'Verbinden Sie Ihren eigenen KI-Assistenten. Ergebnisse geben Sie unter „Aufgaben“ frei.',
  },
  {
    to: 'marketplace',
    at: ['market'],
    t: 'Einrichten müssen Sie nur einmal',
    b: 'Holen Sie sich fertige Schemas und Label-Sets. Danach brauchen Sie diesen Bereich kaum noch.',
  },
  {
    to: 'overview',
    at: ['help'],
    first: true,
    t: 'Und wenn etwas unklar ist',
    b: 'Beim Maskottchen unten rechts bekommen Sie auf jeder Seite die passende Hilfe. Die Tour können Sie dort jederzeit wiederholen.',
  },
];

const anyRead = (S) => S.docs.some(isRead);

export function tourSteps(S) {
  const has = {
    setup: !S.schemas.length,
    data: S.docs.some((d) => isRead(d) && d.schema),
    tasks: S.open.length > 0,
  };
  const all = anyRead(S);
  return TOUR.filter((s) => (all || s.first) && (!s.needs || has[s.needs]));
}

/** `hint`: true = no tour yet, 'more' = short tour done, false = done or dismissed. */
export function tourOffer(S) {
  if (S.hint === 'more') return anyRead(S) ? 'Ihr erstes Dokument ist gelesen.' : null;
  return S.hint ? 'Neu hier?' : null;
}

export const hintAfterTour = (S) => (anyRead(S) ? false : 'more');
