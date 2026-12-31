// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* The mascot sits in the lower right corner; pages end above it, so it covers nothing. It opens the
 * help for the page, the guided set-up and the tour. The tour is docked at the bottom and pushes
 * the page up. */
import { useEffect, useRef, useState } from 'react';

import { declineOffer, loadOffer } from '../api/setup.js';
import { Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { useApp } from '../state/context.js';
import { maySetUp } from '../state/model.js';
import { adopted, unsorted } from '../state/setup.js';
import { hintAfterTour, tourOffer, tourSteps } from '../state/tour.js';
import { Btn, IconBtn } from './kit.js';
import { Toast } from './parts.js';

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
/** Stays usable next to the explained place: the tour, messages with "undo", and closing the menu. */
const FREE = '.tour, .corner .msg, .nav-scrim';

/** Locks everything in the app but the given places. */
function lockAllBut(places) {
  const locked = new Set();
  const walk = (node) => {
    for (const x of node.children) {
      if (places.includes(x)) continue;
      if (places.some((p) => x.contains(p))) walk(x);
      else locked.add(x);
    }
  };
  if (places.length) document.querySelectorAll('.app').forEach(walk);
  document.querySelectorAll('.app [inert]').forEach((x) => locked.has(x) || (x.inert = false));
  locked.forEach((x) => x.inert || (x.inert = true));
}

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
    let frame;
    const track = () => {
      // Looked up every time: the page can still load and redraw, and on phones the menu opens.
      const now = step.at.map((x) => document.querySelector(`[data-tour="${x}"]`)).find(visible);
      if (now && now !== el) now.scrollIntoView({ block: 'nearest' });
      el = now;
      const r = el?.getBoundingClientRect();
      const next = r
        ? [
            Math.max(4, r.left - 6),
            Math.max(4, r.top - 6),
            Math.min(innerWidth - 4, r.right + 6),
            Math.min(innerHeight - 4, r.bottom + 6),
          ]
        : null;
      setSpot((o) => (o && next?.every((x, i) => Math.abs(x - o[i]) < 0.5) ? o : next));
      lockAllBut([...document.querySelectorAll(FREE), ...(el ? [el] : [])]);
      frame = requestAnimationFrame(track);
    };
    frame = requestAnimationFrame(track);
    document.querySelector('.tour .primary')?.focus({ preventScroll: true });
    return () => {
      cancelAnimationFrame(frame);
      lockAllBut([]);
    };
  }, [step]);
  return spot;
}

/** How long the result of a finished step stays in view before the tour goes on. */
const DONE_MS = 1200;

const Choice = ({ icon, label, text, onClick }) =>
  html`<button type="button" onClick=${onClick}>
    <${Icon} n=${icon} s=${20} /><span><b>${label}</b><small>${text}</small></span>
  </button>`;

export function Help({ toast, onCloseToast }) {
  const { S, A, route } = useApp();
  const [help, setHelp] = useState(false);
  const [tour, setTour] = useState(null);
  const [note, setNote] = useState(null);
  const button = useRef(null);
  const have = adopted(S.schemas);
  // Asked again when documents have been read or sorted, or schemas have come or gone.
  const waiting = [...unsorted(S.docs).map((d) => d.id), ...have].sort().join();
  useEffect(() => {
    if (!maySetUp(S)) return undefined;
    let current = true;
    loadOffer(S.user.id, have)
      .then((found) => current && setNote(found))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [waiting]);
  const step = tour?.steps[tour.i] ?? null;
  const spot = useSpotlight(step);
  const [title, text] = HELP[HELP_OF[route[0]] ?? route[0]] ?? HELP.overview;
  const start = () => {
    setHelp(false);
    A.setImportOpen(false);
    setTour({ i: 0, steps: tourSteps(S) });
  };
  const close = () => {
    setHelp(false);
    setTour(null);
  };
  const openSetup = (offer) => {
    close();
    // What opens now gives the focus back to the mascot when it closes.
    button.current?.focus();
    A.setSetup({ offer });
  };
  const finish = () => {
    A.setHint(hintAfterTour(S));
    close();
  };
  const last = step && tour.i === tour.steps.length - 1;
  const move = (d) => setTour({ steps: tour.steps, i: tour.i + d });
  // Doing what a step explains finishes it, just like "Weiter".
  const begun = useRef(null);
  useEffect(() => {
    if (!step || tour.done) return;
    if (begun.current?.tour !== tour) {
      if (route.join('/') === step.to) begun.current = { tour, S };
    } else if (step.done?.(begun.current.S, S)) setTour({ ...tour, done: true });
    // Someone who goes elsewhere is not brought back.
    else if (route[0] !== step.to) close();
  });
  useEffect(() => {
    if (!tour?.done) return undefined;
    let timer;
    const next = () => {
      // An open dialog may still show something that is needed, such as the key of a new agent.
      if (document.querySelector('.veil')) timer = setTimeout(next, 300);
      else if (last) finish();
      else move(1);
    };
    timer = setTimeout(next, DONE_MS);
    return () => clearTimeout(timer);
  }, [tour]);
  useEffect(() => {
    if (!step && !help) return undefined;
    const esc = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      // In a field, Escape belongs to the field.
      if (e.target.closest?.('input,textarea,select')) return;
      e.preventDefault();
      close();
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [!!step, help]);
  const offer = tourOffer(S);
  // What was noticed in the documents is more specific than the tour.
  const hint = note
    ? {
        text: note.text,
        label: 'Ansehen',
        // It stays for those who close the proposal undecided, and goes once documents are sorted.
        run: () => openSetup(note.proposal),
        hide: () => {
          setNote(null);
          declineOffer(S.user.id, note, have);
        },
      }
    : offer && { text: offer, label: 'Tour starten', run: start, hide: () => A.setHint(false) };
  const mascot = () => {
    // The last step points here: opening the help ends the tour.
    if (step) finish();
    if (help) close();
    else setHelp(true);
  };
  return html`<div class="corner ui">
      <div class="msg" role="status" aria-live="polite">
        ${
          toast
            ? html`<${Toast}
                key=${toast.id}
                text=${toast.text}
                undo=${toast.undo}
                close=${onCloseToast}
              />`
            : null
        }
      </div>
      ${
        help
          ? html`<section id="page-help" class="talk" aria-live="polite" aria-label="Hilfe zu dieser Seite">
              <h2>${title}</h2>
              <p>${text}</p>
              <div class="picks">
                ${maySetUp(S) ? html`<${Choice} icon="wand-sparkles" label="Schnelleinrichtung" text="Liest Ihre Dokumente und schlägt eine passende Einrichtung vor." onClick=${() => openSetup()} />` : null}
                <${Choice} icon="route" label="Tour" text="Zeigt Ihnen die wichtigsten Bereiche der App." onClick=${start} />
              </div>
              <div class="talk-b">
                <${Btn} kind="primary" onClick=${close}>Alles klar</${Btn}>
              </div>
            </section>`
          : null
      }
      ${hint && !toast && route[0] === 'overview' && !help && !step ? html`<span class="hint"><span>${hint.text}</span> <button type="button" class="lnk" onClick=${hint.run}>${hint.label}</button><${IconBtn} n="x" s=${14} label="Hinweis ausblenden" onClick=${hint.hide} /></span>` : null}
      <button
        ref=${button}
        type="button"
        class="masc"
        data-tour="help"
        title=${help ? 'Hilfe schließen' : 'Hilfe zu dieser Seite'}
        aria-expanded=${help}
        aria-controls="page-help"
        aria-label=${help ? 'Hilfe schließen' : 'Hilfe zu dieser Seite'}
        onClick=${mascot}
      >
        <img src=${MASCOT} alt="" />
      </button>
    </div>
    ${
      step
        ? html`<div class="tour-b" aria-hidden="true" hidden=${!!tour.done}>${spot ? html`<i style=${{ left: spot[0], top: spot[1], width: spot[2] - spot[0], height: spot[3] - spot[1] }}></i>` : null}</div>
            <section class="tour ui" aria-live="polite" aria-label="Tour">
              <img src=${MASCOT} alt="" />
              <div>
                <h2>${step.t}</h2>
                <p>${step.b}</p>
              </div>
              <div class="talk-b">
                <span class="soft num">${tour.done ? html`<${Icon} n="circle-check" c="var(--dv-color-ok)" />Erledigt` : `${tour.i + 1} von ${tour.steps.length}`}</span>${tour.i > 0 ? html`<${Btn} onClick=${() => move(-1)}>Zurück</${Btn}>` : null}${last ? null : html`<${Btn} onClick=${close}>Beenden</${Btn}>`}<${Btn} kind="primary" onClick=${last ? finish : () => move(1)}>${last ? 'Fertig' : 'Weiter'}</${Btn}>
              </div>
            </section>`
        : null
    }`;
}
