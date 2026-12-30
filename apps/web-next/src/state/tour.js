// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* The guided tour: a short one for an empty archive, the full one once a document has been read. */
import { can, canOpen, isRead, maySetUp } from './model.js';

/**
 * `at`: the places a step points to; the first visible one wins (on phones that is the menu).
 * `first`: shown while nothing has been read yet; the other steps would explain empty pages.
 * `done`: whether the person has just done what the step is about, compared with its start.
 */
const more = (key) => (was, S) => S[key].length > was[key].length;
const went =
  (...pages) =>
  (was, S) =>
    pages.includes(S.route[0]);
const either =
  (...tests) =>
  (was, S) =>
    tests.some((t) => t(was, S));
/** One of the open tasks is gone; new ones may have come in meanwhile. */
const answered = (was, S) => was.open.some((t) => !S.open.some((x) => x.id === t.id));
const moved = (was, S) =>
  S.docs.some((d) => (was.docs.find((x) => x.id === d.id) ?? d).folder !== d.folder);
const openedFolder = (was, S) => S.route[0] === 'folders' && !!S.route[1];

const TOUR = [
  {
    to: 'overview',
    at: ['setup'],
    done: more('schemas'),
    first: true,
    needs: 'setup',
    t: 'Sagen Sie zuerst, wessen Dokumente das sind',
    b: 'Wählen Sie eine Vorlage. Docuvate legt dann passende Ordner, Schemas und Labels an. Sie können alles später ändern.',
  },
  {
    to: 'overview',
    at: ['data'],
    done: went('doc', 'data', 'documents'),
    needs: 'data',
    t: 'Hier sehen Sie, was wann ansteht',
    b: 'Jede Zeile ist eine Dokumentart. Kästchen sind Zahlungen, Balken sind Laufzeiten. Ein Klick öffnet das Dokument.',
  },
  {
    to: 'overview',
    at: ['import', 'menu'],
    done: more('docs'),
    first: true,
    needs: 'import',
    t: 'Neue Dokumente kommen über „Importieren“',
    b: 'Klicken Sie darauf oder ziehen Sie Dateien einfach ins Fenster. Docuvate liest sie im Hintergrund, Sie können weiterarbeiten.',
  },
  {
    to: 'documents',
    at: ['views'],
    done: went('folders', 'data', 'deadlines'),
    t: 'Vier Ansichten, dieselben Dokumente',
    b: 'Als Liste, in Ordnern, als Tabelle mit den gelesenen Daten oder als Kalender mit Zahlungen und Fristen.',
  },
  {
    to: 'folders',
    at: ['columns'],
    done: either(openedFolder, went('doc'), more('folders'), moved),
    t: 'Ordner blättern Sie in Spalten durch',
    b: 'Klicken Sie einen Ordner an, dann öffnet sich rechts sein Inhalt. Dokumente verschieben Sie, indem Sie sie auf einen Ordner ziehen.',
  },
  {
    to: 'tasks',
    at: ['question'],
    done: answered,
    needs: 'tasks',
    t: 'Aufgaben: Hier entscheiden Sie',
    b: 'Links steht, was zuerst dran ist. In der Mitte sehen Sie die Stelle im Dokument, rechts antworten Sie mit einem Klick.',
  },
  {
    to: 'overview',
    at: ['autos', 'menu'],
    done: went('automation', 'automations'),
    section: 'automations',
    t: 'Automationen nehmen Ihnen Arbeit ab',
    b: 'Zum Beispiel an Kündigungsfristen denken. Die Zahl daneben zeigt, wo eine Automation eine Antwort von Ihnen braucht.',
  },
  {
    to: 'agents',
    at: ['agents'],
    done: more('agents'),
    t: 'Agenten erledigen mehrere Schritte',
    b: 'Verbinden Sie Ihren eigenen KI-Assistenten. Ergebnisse geben Sie unter „Aufgaben“ frei.',
  },
  {
    to: 'marketplace',
    at: ['market'],
    done: either(more('schemas'), more('tags')),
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
    setup: !S.schemas.length && maySetUp(S),
    import: can(S, 'documents.create'),
    data: S.docs.some((d) => isRead(d) && d.schema),
    tasks: S.open.length > 0,
  };
  const all = anyRead(S);
  return TOUR.filter(
    (s) => (all || s.first) && canOpen(S, s.section ?? s.to) && (!s.needs || has[s.needs])
  );
}

/** `hint`: true = no tour yet, 'more' = short tour done, false = done or dismissed. */
export function tourOffer(S) {
  if (S.hint === 'more') return anyRead(S) ? 'Ihr erstes Dokument ist gelesen.' : null;
  return S.hint ? 'Neu hier?' : null;
}

export const hintAfterTour = (S) => (anyRead(S) ? false : 'more');
