// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* The strip at the bottom has its own space: messages on the left, help with the mascot on the
 * right. Help and tour open inside it and push the page up, so they never cover anything. */
import { useEffect, useState } from 'react';

import { Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { useApp } from '../state/context.js';
import { isRead } from '../state/model.js';
import { Btn, IconBtn } from './kit.js';

const MASCOT = '/mascot/mascot-base/mascot-base-480.webp';

const HELP = {
  overview: [
    'Übersicht',
    'Der Zeitstrahl zeigt alle Dokumente mit einem Schema auf derselben Zeitachse. Kästchen sind Zahlungen, Balken sind Laufzeiten, die Raute ist der letzte Kündigungstag. Klicken Sie etwas an, um das Dokument zu öffnen.',
  ],
  documents: [
    'Dokumente',
    'Oben wechseln Sie zwischen Liste, Ordnern, Daten und Kalender. Es sind immer dieselben Dokumente. Mit den Filtern grenzen Sie auf einen Ordner oder ein Label ein.',
  ],
  folders: [
    'Ordner',
    'Jede Spalte zeigt den Inhalt des Ordners links davon. Ziehen Sie Dokumente auf einen Ordner oder in eine Spalte, um sie zu verschieben. Mit den Pfeiltasten geht es auch.',
  ],
  tasks: [
    'Aufgaben',
    'Docuvate fragt nur, wenn es etwas nicht sicher weiß. Sie können alles mit der Tastatur erledigen: Enter für Ja, E zum Ändern, N für „steht nicht drin“, S zum Überspringen.',
  ],
  data: [
    'Daten',
    'Jede Dokumentart hat eigene Felder, deshalb sehen Sie immer ein Schema auf einmal. „Veröffentlichen“ hält eine Fassung unverändert fest, zum Beispiel für die Steuer.',
  ],
  deadlines: [
    'Kalender',
    'Fälligkeiten und Fristen kommen aus Ihren Dokumenten. Ist ein Datum falsch, öffnen Sie das Dokument und ändern dort den Wert.',
  ],
  doc: [
    'Dokument',
    'Rechts stehen die gelesenen Werte. Klicken Sie einen an, um die Stelle im Dokument zu sehen. Mit den Werkzeugen oben zeichnen Sie selbst Felder, Tabellen und Überschriften ein.',
  ],
  automations: [
    'Automationen',
    'Eine Automation wartet auf ein Ereignis, erledigt etwas und fragt Sie, wenn sie eine Entscheidung braucht. Hier schalten Sie sie ein und aus.',
  ],
  automation: [
    'Automation',
    'Parameter ändern Sie direkt hier, den Ablauf unter „Ablauf bearbeiten“. Eine neue Automation gilt für neue Dokumente. Mit „Auf vorhandene Dokumente anwenden“ holen Sie den Rest nach.',
  ],
  agents: [
    'Agenten',
    'Ein Agent ist ein Programm von Ihnen, zum Beispiel ein KI-Assistent auf Ihrem Rechner. Er holt sich Aufträge bei Docuvate ab und liefert Ergebnisse.',
  ],
  agent: [
    'Agent',
    'Unter „Rechte“ legen Sie fest, ob der Agent nur vorschlägt oder selbst ablegen darf. Löschen, Werte bestätigen, Veröffentlichen und alles nach außen bleibt immer bei Ihnen.',
  ],
  structure: [
    'Struktur',
    'Hier legen Sie einmal fest, was Docuvate lesen soll. Am schnellsten geht es mit fertigen Schemas und Label-Sets aus dem Marktplatz. Für den Alltag brauchen Sie diesen Bereich nicht.',
  ],
  schema: [
    'Schema',
    'Ein Schema beschreibt, welche Angaben in einer Dokumentart stehen. Änderungen sind zuerst ein Entwurf und gelten erst, wenn Sie ihn oben rechts aktivieren.',
  ],
  settings: ['Einstellungen', 'Sprache, Aussehen, Zeitzone und die Sicherheit Ihres Kontos.'],
  admin: [
    'Administration',
    'Diesen Bereich sehen nur Sie als Betreiber. Hier verwalten Sie die Konten dieser Installation und prüfen Einreichungen für den Marktplatz.',
  ],
};
const HELP_OF = {
  schemas: 'structure',
  labels: 'structure',
  connectors: 'structure',
  marketplace: 'structure',
};

/** `at`: the places a step points to; the first visible one wins (on phones that is the menu). */
const TOUR = [
  {
    to: 'overview',
    at: ['data'],
    docs: true,
    t: 'Hier sehen Sie, was wann ansteht',
    b: 'Jede Zeile ist eine Dokumentart. Kästchen sind Zahlungen, Balken sind Laufzeiten. Ein Klick öffnet das Dokument.',
  },
  {
    to: 'overview',
    at: ['import', 'menu'],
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
    open: true,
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
    t: 'Und wenn etwas unklar ist',
    b: 'Hier unten bekommen Sie auf jeder Seite die passende Hilfe. Die Tour können Sie dort jederzeit wiederholen.',
  },
];
const visible = (el) => {
  const r = el?.getBoundingClientRect();
  return (
    !!r &&
    r.width > 0 &&
    r.right > 0 &&
    r.left < innerWidth &&
    getComputedStyle(el).visibility !== 'hidden'
  );
};
const INERT = '.app > .side, .main > :not(.strip)';

/** Everything but the explained place is dimmed and cannot be clicked or focused. */
function useSpotlight(step) {
  const { A } = useApp();
  const [spot, setSpot] = useState(null);
  useEffect(() => {
    if (!step) {
      setSpot(null);
      return undefined;
    }
    A.setNavOpen(false);
    nav(step.to);
    if (step.section) A.openSection(step.section);
    let el = null;
    let tries = 0;
    let timer;
    let frame;
    const lock = (on) => document.querySelectorAll(INERT).forEach((x) => (x.inert = on));
    const track = () => {
      if (el?.isConnected) {
        const r = el.getBoundingClientRect();
        const next = [
          Math.max(4, r.left - 6),
          Math.max(4, r.top - 6),
          Math.min(innerWidth - 4, r.right + 6),
          Math.min(innerHeight - 4, r.bottom + 6),
        ];
        setSpot((o) => (o?.every((x, i) => Math.abs(x - next[i]) < 0.5) ? o : next));
      }
      // The page behind can still load and redraw: what appears later is locked too.
      lock(true);
      frame = requestAnimationFrame(track);
    };
    const find = () => {
      el = step.at.map((x) => document.querySelector(`[data-tour="${x}"]`)).find(visible);
      if (el) el.scrollIntoView({ block: 'nearest' });
      else if (tries++ < 40) timer = setTimeout(find, 50);
    };
    timer = setTimeout(find, 60);
    frame = requestAnimationFrame(track);
    document.querySelector('.talk-b .primary')?.focus({ preventScroll: true });
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      lock(false);
    };
  }, [step]);
  return spot;
}

export function Strip({ toast, onCloseToast }) {
  const { S, A, route } = useApp();
  const [help, setHelp] = useState(false);
  const [tour, setTour] = useState(null);
  const step = tour?.steps[tour.i] ?? null;
  const spot = useSpotlight(step);
  const [title, text] = HELP[HELP_OF[route[0]] ?? route[0]] ?? HELP.overview;
  const start = () => {
    setHelp(false);
    A.setImportOpen(false);
    setTour({
      i: 0,
      steps: TOUR.filter(
        (s) => (!s.docs || S.docs.some((d) => isRead(d) && d.schema)) && (!s.open || S.open.length)
      ),
    });
  };
  const close = () => {
    setHelp(false);
    setTour(null);
  };
  const finish = () => {
    A.hideHint();
    close();
  };
  useEffect(() => {
    if (!step && !help) return undefined;
    const esc = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      close();
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [!!step, help]);
  const open = help || step;
  const last = step && tour.i === tour.steps.length - 1;
  const move = (d) => setTour({ ...tour, i: tour.i + d });
  return html`${step ? html`<div class="tour-b" aria-hidden="true">${spot ? html`<i style=${{ left: spot[0], top: spot[1], width: spot[2] - spot[0], height: spot[3] - spot[1] }}></i>` : null}</div>` : null}
    <aside
      class=${'strip ui' + (open ? ' open' : '') + (step ? ' lead' + (step.at.includes('help') ? ' last' : '') : '')}
      aria-label="Meldungen und Hilfe"
    >
      ${
        open
          ? html`<section
              class="talk"
              aria-live="polite"
              aria-label=${step ? 'Tour' : 'Hilfe zu dieser Seite'}
            >
              <img src=${MASCOT} alt="" />
              <div>
                <h2>${step ? step.t : title}</h2>
                <p>${step ? step.b : text}</p>
              </div>
              <div class="talk-b">
                ${
                  step
                    ? html`<span class="soft num">${tour.i + 1} von ${tour.steps.length}</span>${tour.i > 0 ? html`<${Btn} onClick=${() => move(-1)}>Zurück</${Btn}>` : null}${last ? null : html`<${Btn} onClick=${close}>Beenden</${Btn}>`}<${Btn} kind="primary" onClick=${last ? finish : () => move(1)}>${last ? 'Fertig' : 'Weiter'}</${Btn}>`
                    : html`<${Btn} onClick=${start}>Tour starten</${Btn}><${Btn} kind="primary" onClick=${close}>Alles klar</${Btn}>`
                }
              </div>
            </section>`
          : null
      }
      <div class="strip-r">
        <div class="msg" role="status" aria-live="polite">
          ${
            toast
              ? html`<div class="toast" key=${toast.id}>
                  <span>${toast.text}</span>${
                    toast.undo
                      ? html`<${Btn} onClick=${() => {
                          toast.undo();
                          onCloseToast();
                        }}>Rückgängig</${Btn}>`
                      : null
                  }<${IconBtn} n="x" s=${16} label="Meldung schließen" onClick=${onCloseToast} />
                </div>`
              : null
          }
        </div>
        ${S.hint && !open && !toast ? html`<span class="hint">Neu hier? <button type="button" class="lnk" onClick=${start}>Tour starten</button><${IconBtn} n="x" s=${14} label="Hinweis ausblenden" onClick=${A.hideHint} /></span>` : null}
        <button
          type="button"
          class="masc"
          disabled=${!!step}
          data-tour="help"
          aria-expanded=${!!open}
          aria-label=${open ? 'Hilfe schließen' : 'Hilfe zu dieser Seite'}
          onClick=${() => (open ? close() : setHelp(true))}
        >
          <span>${open ? 'Schließen' : 'Hilfe'}</span
          >${open ? html`<${Icon} n="x" s=${18} />` : html`<img src=${MASCOT} alt="" />`}
        </button>
      </div>
    </aside>`;
}
