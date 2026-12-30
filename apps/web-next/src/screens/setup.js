// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Guided set-up with the mascot: documents, proposal, done. It opens in front of the app on a
 * person's first start and later from the mascot. Nothing but the uploads is created before the
 * person agrees. */
import { useEffect, useRef, useState } from 'react';

import { uploadFile } from '../api/actions.js';
import { api } from '../api/client.js';
import { applySetup, record, undoSetup } from '../api/setup.js';
import { Btn } from '../components/kit.js';
import { Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { useFileDrop } from '../lib/useFileDrop.js';
import { plural } from '../lib/values.js';
import {
  adopted,
  areaPlan,
  chosen,
  emptyPlan,
  highlights,
  isNewKind,
  kinds,
  list,
  longDate,
  nextPayment,
  onlySorts,
  proposedPlan,
  title,
  unsorted,
  withKinds,
} from '../state/setup.js';
import { STARTERS } from '../state/starters.js';
import { loadMarketplace } from './marketplace.js';

const STEPS = ['Dokumente', 'Vorschlag', 'Fertig'];
const STEP_OF = { hello: 0, reading: 0, ask: 0, choose: 0, propose: 1, finish: 2 };
const POLL_MS = 1200;
/** As many documents as the API takes for one proposal. */
const MAX_PROPOSAL = 50;
const isOpen = (doc) => ['uploaded', 'queued', 'extracting'].includes(doc.status);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const fresh = (docs) => Promise.all(docs.map((d) => api('/documents/' + d.id).catch(() => d)));

const Tick = () => html`<span class="gs-tick"><${Icon} n="check" /></span>`;
const Mascot = ({ pose = 'mascot-base', small }) =>
  html`<img
    class=${small ? 'gs-masc small' : 'gs-masc'}
    src=${`/mascot/${pose}/${pose}-960.webp`}
    alt=""
  />`;
const Say = ({ head, children }) =>
  html`<div class="gs-say">
    <h1 tabindex="-1">${head}</h1>
    ${children && html`<p>${children}</p>`}
  </div>`;
const Problem = ({ children }) =>
  children ? html`<p class="gs-err" role="alert">${children}</p>` : null;
/** A choice that reads as a chip and works as a checkbox. */
const Chip = ({ name, on, set, disabled }) =>
  html`<label class="gs-chip"
    ><input
      type="checkbox"
      checked=${on}
      disabled=${disabled}
      onChange=${(e) => set(e.target.checked)}
    /><span>${name}</span></label
  >`;

/** A copy of the set with or without the key. */
const flipped = (set, key, on) => {
  const next = new Set(set);
  if (on) next.add(key);
  else next.delete(key);
  return next;
};

const Areas = ({ pick, other }) =>
  html`<div class="gs-pick">${STARTERS.map((s) => html`<${Btn} key=${s.id} onClick=${() => pick(areaPlan(s))}>${s.short}</${Btn}>`)}<${Btn} onClick=${other}>Etwas anderes</${Btn}></div>`;

/** Kinds of documents by hand: templates by category, search and own names. */
function Choose({ plan, market, nameOf, next, back, skip }) {
  const [ids, setIds] = useState(
    () => new Set(plan.schemas.map((s) => s.id).filter((id) => !plan.off.has('schema:' + id)))
  );
  const [own, setOwn] = useState(() => new Set(plan.labels));
  const [q, setQ] = useState('');
  const search = useRef(null);
  const name = q.trim();
  const isNew = isNewKind(name, market, [...own]);
  const add = () => {
    setOwn(flipped(own, name, true));
    setQ('');
    search.current.focus();
  };
  const n = ids.size + own.size;
  return html`<${Say} head="Welche Dokumente möchten Sie verwalten?">Wählen Sie aus, was bei Ihnen vorkommt. Was fehlt, geben Sie einfach ein.</${Say}>
    <div class="gs-picker">
      <input ref=${search} class="input" type="search" maxLength="60" placeholder="Dokumentart suchen oder eingeben" aria-label="Dokumentart suchen oder eingeben" value=${q} onChange=${(e) => setQ(e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && isNew && add()} />
      <div class="gs-kinds">
        ${isNew ? html`<div class="gs-own"><${Btn} onClick=${add}>„${name}“ als eigene Dokumentart hinzufügen</${Btn}><small>Dafür entsteht ein Label. Felder können Sie später festlegen.</small></div>` : null}
        ${
          own.size
            ? html`<fieldset>
                <legend>Eigene</legend>
                <div class="gs-chips">
                  ${[...own].map((x) => html`<${Chip} key=${x} name=${x} on set=${(on) => setOwn(flipped(own, x, on))} />`)}
                </div>
              </fieldset>`
            : null
        }
        ${kinds(market, name).map(
          (c) =>
            html`<fieldset key=${c.label}>
              <legend>${c.label}</legend>
              <div class="gs-chips">
                ${c.items.map((s) => html`<${Chip} key=${s.id} name=${s.name} on=${ids.has(s.id)} set=${(on) => setIds(flipped(ids, s.id, on))} />`)}
              </div>
            </fieldset>`
        )}
      </div>
    </div>
    <div class="gs-acts gs-stick"><${Btn} kind="primary big" disabled=${!n} onClick=${() => next(withKinds(plan, [...ids], [...own], nameOf))}>${n ? `Mit ${plural(n, 'Dokumentart', 'Dokumentarten')} fortfahren` : 'Weiter'}</${Btn}>
      <div class="gs-pick">${back && html`<${Btn} kind="ghost" onClick=${back}>Zurück</${Btn}>`}<${Btn} kind="ghost" onClick=${skip}>Ohne Vorlage beginnen</${Btn}></div>
    </div>`;
}

/** Short at first; every detail and every choice is one click away. */
function Proposal({ plan, set, docs, entryOf, nameOf, sorts, choose, accept, back }) {
  const [off, setOff] = useState(plan.off);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState(null);
  const body = useRef(null);
  useEffect(() => {
    if (open) body.current.querySelector('input, button').focus({ preventScroll: true });
  }, [open]);
  const now = { ...plan, off };
  const choice = chosen(now, set, nameOf);
  const flip = (key) => (on) => setOff(flipped(off, key, !on));
  // Sorting creates nothing, so there is nothing to list.
  const extras = sorts
    ? []
    : [
        choice.folders.length && plural(choice.folders.length, 'Ordner', 'Ordner'),
        choice.labels.length && plural(choice.labels.length, 'Label', 'Labels'),
      ].filter(Boolean);
  const unknown = plan.unknown?.length ?? 0;
  const docsOf = (s) => docs.filter((d) => s.documentIds.includes(d.id));
  const assigns = choice.schemas.some((s) => s.documentIds.length);
  const captures = (id) => {
    const names = highlights(entryOf(id)).map((x) => `„${x}“`);
    return `Erfasst unter anderem ${list(names)}.`;
  };
  const go = async () => {
    setState({ busy: true });
    try {
      await accept(choice, now);
    } catch (e) {
      setState({ error: e.message });
    }
  };
  return html`<${Mascot} small />
    <${Say} head="Mein Vorschlag für Sie">${
      sorts
        ? 'Diese Dokumente passen zu Ihren Dokumentarten. Wenn Sie zustimmen, ordne ich sie zu. Sie können es später ändern.'
        : assigns
          ? 'Wenn Sie zustimmen, lege ich alles an und ordne die erkannten Dokumente zu. Sie können es später ändern.'
          : 'Angelegt wird erst etwas, wenn Sie zustimmen. Sie können alles später ändern.'
    }</${Say}>
    ${
      open
        ? html`<div class="gs-details" ref=${body}>
            <p class="gs-why"><b>Warum dieser Schritt?</b> Docuvate weiß dadurch, welche Angaben für Sie wichtig sind. So kann es Dokumente zuordnen und an Fristen erinnern.</p>
            <div class="gs-plan"><h2>Dokumentarten</h2>
              <ul>${plan.schemas.map(
                (s) =>
                  html`<li key=${s.id}>
                    <label
                      ><input
                        type="checkbox"
                        checked=${!off.has('schema:' + s.id)}
                        onChange=${(e) => flip('schema:' + s.id)(e.target.checked)}
                      /><span><b>${nameOf(s.id)}</b><small>${captures(s.id)}</small></span></label
                    >
                    ${
                      s.documentIds.length
                        ? html`<div
                            class="gs-chips"
                            role="group"
                            aria-label=${`Dokumente für ${nameOf(s.id)}`}
                          >
                            ${docsOf(s).map((d) => html`<${Chip} key=${d.id} name=${title(d.filename)} on=${!off.has('schema:' + s.id) && !off.has('doc:' + d.id)} set=${flip('doc:' + d.id)} disabled=${off.has('schema:' + s.id)} />`)}
                          </div>`
                        : null
                    }
                  </li>`
              )}</ul>
              <${Btn} onClick=${() => choose(now)}>Weitere Dokumentarten auswählen</${Btn}>
            </div>
            ${
              choice.allLabels.length && !sorts
                ? html`<div class="gs-plan">
                    <h2>Labels</h2>
                    <small
                      >Ausgegraute Labels gehören zu einer gewählten Dokumentart. Docuvate erkennt
                      sie daran.</small
                    >
                    <div class="gs-chips">
                      ${choice.allLabels.map((name) => html`<${Chip} key=${name} name=${name} on=${choice.labels.includes(name)} set=${flip('label:' + name)} disabled=${choice.needed.has(name)} />`)}
                    </div>
                  </div>`
                : null
            }
            ${
              plan.folders.length
                ? html`<div class="gs-plan">
                    <h2>Ordner</h2>
                    <div class="gs-chips">
                      ${plan.folders.map((name) => html`<${Chip} key=${name} name=${name} on=${!off.has('folder:' + name)} set=${flip('folder:' + name)} />`)}
                    </div>
                  </div>`
                : null
            }
          </div>`
        : html`<ul class="gs-found">
            ${choice.schemas.map((s) => html`<li key=${s.id}><${Tick} />${nameOf(s.id)}${s.documentIds.length > 1 ? html`<small>${s.documentIds.length} Dokumente</small>` : null}</li>`)}
            ${plan.labels.map((name) => html`<li key=${'own-' + name}><${Tick} />${name}</li>`)}
            ${extras.length ? html`<li><${Tick} />${list(extras)}</li>` : null}
          </ul>`
    }
    ${unknown ? html`<p class="gs-why">${plural(unknown, 'Dokument', 'Dokumente')} konnte ich keiner Art sicher zuordnen. ${unknown === 1 ? 'Es bleibt' : 'Sie bleiben'} im Posteingang.</p>` : null}
    <div class="gs-acts">
      <${Btn} kind="primary big" disabled=${state?.busy || !(sorts ? assigns : choice.schemas.length + choice.labels.length + choice.folders.length)} onClick=${go}>${state?.busy ? (sorts ? 'Wird zugeordnet …' : 'Wird eingerichtet …') : state?.error ? 'Erneut versuchen' : sorts ? 'Dokumente zuordnen' : 'Einrichtung übernehmen'}</${Btn}>
      <${Problem}>${state?.error}</${Problem}>
      ${open ? null : html`<${Btn} kind="ghost" onClick=${() => setOpen(true)}>Details ansehen und anpassen</${Btn}>`}
      ${back && html`<${Btn} kind="ghost" onClick=${back}>Zurück</${Btn}>`}
    </div>`;
}

function Finish({ docs, entries, sorts, open, leave, undo }) {
  const [next, setNext] = useState(null);
  const [state, setState] = useState(null);
  // The first use: a payment the documents already tell about. It shows as soon as it is read.
  useEffect(() => {
    let alive = true;
    const look = async () => {
      let now = docs;
      for (let i = 0; alive && now.length && i < 15; i++) {
        now = await fresh(now);
        const found = nextPayment(now, entries);
        if (found) return alive && setNext(found);
        await wait(POLL_MS);
      }
      return undefined;
    };
    look();
    return () => {
      alive = false;
    };
  }, []);
  const back = async () => {
    setState({ busy: true });
    try {
      await undo();
    } catch (e) {
      setState({ error: e.message });
    }
  };
  return html`<${Mascot} pose="unreachable" />
    <${Say} head=${sorts ? 'Ihre Dokumente sind zugeordnet' : 'Ihr Docuvate ist eingerichtet'}>Ich melde mich, wenn Sie eine Angabe prüfen sollten.</${Say}>
    <div class="gs-cards">
      ${
        next
          ? html`<div class="gs-card">
              <div>
                <b>Nächste Zahlung am ${longDate(next.date)}</b
                ><small>Gefunden in „${title(next.doc.filename)}“</small>
              </div>
              ${next.amount ? html`<span class="num">${next.amount.replace(/\s*EUR$/, ' €')}</span>` : null}
            </div>`
          : null
      }
      ${open ? html`<div class="gs-card"><div><b>${plural(open, 'Dokument ist', 'Dokumente sind')} noch nicht zugeordnet</b><small>Docuvate zeigt sie in einer Liste, mit Vorschlägen.</small></div><${Btn} onClick=${() => leave('tasks/sort')}>Zuordnen</${Btn}></div>` : null}
      <div class="gs-card"><div><b>Neue Dokumente automatisch abholen</b><small>Aus einem E-Mail-Postfach, von einem Scanner oder aus Paperless‑ngx.</small></div><${Btn} onClick=${() => leave('connectors')}>Einrichten</${Btn}></div>
    </div>
    <div class="gs-acts">
      <${Btn} kind="primary big" onClick=${() => leave('overview')}>Zur Übersicht</${Btn}>
      <${Problem}>${state?.error}</${Problem}>
      <${Btn} kind="ghost" disabled=${state?.busy} onClick=${back}>${sorts ? 'Zuordnung' : 'Einrichtung'} rückgängig machen</${Btn}>
    </div>`;
}

/**
 * `onLeave(changed)` ends it; `changed` says whether the workspace has to be loaded again. With an
 * `offer` (a proposal of the API) it begins there. `workspace`: the documents and schemas there are.
 */
export function Setup({ offer, workspace, onLeave, leaveRef }) {
  const [scene, setScene] = useState(offer ? null : { at: 'hello' });
  const [docs, setDocs] = useState([]);
  const [market, setMarket] = useState(null);
  const file = useRef(null);
  const root = useRef(null);
  // What the running steps share; none of it is drawn.
  const run = useRef({ alive: true, changed: false, hurry: false, made: record() }).current;
  const step = STEP_OF[scene?.at] ?? 0;
  // As they were when it opened: what it creates itself does not change what it says.
  const [have] = useState(() => adopted(workspace.schemas));
  const [waiting] = useState(() => unsorted(workspace.docs));

  const leave = (path) => {
    if (path) nav(path);
    onLeave(run.changed);
  };
  // Escape in the dialog around it.
  if (leaveRef) leaveRef.current = leave;
  const hello = (error) => setScene({ at: 'hello', error });
  const ask = () => setScene({ at: 'ask' });
  /** The marketplace; without it there is nothing to propose from. */
  const show = async (next) => {
    try {
      setMarket(await loadMarketplace());
      setScene(next);
    } catch (e) {
      hello(e.message);
    }
  };
  const choose = (plan, back) => show({ at: 'choose', plan, back });
  const propose = (plan, back) => show({ at: 'propose', plan, back });

  const read = async (files) => {
    if (!files.length) return;
    let now = [...docs];
    const put = (next) => {
      now = next;
      if (run.alive) setDocs(next);
    };
    run.hurry = false;
    setScene({ at: 'reading' });
    let failed;
    for (const f of files) {
      try {
        const doc = await uploadFile(f);
        run.changed = true;
        put([...now, doc]);
      } catch (e) {
        failed ??= e;
      }
      if (!run.alive) return;
    }
    if (!now.length) return hello(failed.message);
    while (run.alive && !run.hurry && now.some(isOpen)) {
      await wait(POLL_MS);
      put(await fresh(now));
    }
    if (run.alive) await suggest(now);
  };
  /** The proposal for documents that have been read. */
  const suggest = async (found) => {
    const documentIds = found
      .filter((d) => !isOpen(d) && d.status !== 'failed')
      .slice(0, MAX_PROPOSAL)
      .map((d) => d.id);
    try {
      const plan = await api('/setup/proposals', { method: 'POST', body: { documentIds } });
      if (plan.schemas.length) return await propose(proposedPlan(plan));
    } catch {
      // Without a proposal one question is enough to go on.
    }
    ask();
  };
  /** Documents that came in before there was a set-up. */
  const sortWaiting = async () => {
    setScene({ at: 'hello', busy: true });
    const found = await fresh(waiting.slice(0, MAX_PROPOSAL).map((d) => d.api));
    if (!run.alive) return;
    setDocs(found);
    await suggest(found);
  };

  useEffect(() => {
    run.alive = true;
    if (offer) {
      const ids = offer.schemas.flatMap((s) => s.documentIds);
      // Their names explain the proposal.
      Promise.all(ids.map((id) => api('/documents/' + id).catch(() => null))).then((found) => {
        if (!run.alive) return;
        setDocs(found.filter(Boolean));
        propose(proposedPlan(offer));
      });
    }
    return () => {
      run.alive = false;
    };
  }, []);
  useEffect(() => {
    if (root.current.parentElement) root.current.parentElement.scrollTop = 0;
    // The new sentence is read out, and the keyboard goes on from there.
    root.current.querySelector('h1')?.focus({ preventScroll: true });
  }, [scene]);
  const over = useFileDrop(['hello', 'ask'].includes(scene?.at) ? read : null);

  const nameOf = (id) => market.schemas.find((x) => x.id === id)?.name ?? id;
  const entryOf = (id) => market.schemas.find((x) => x.id === id);
  const areas = (back) =>
    html`<${Areas}
      pick=${(plan) => propose(plan, back)}
      other=${() => choose(emptyPlan(), back)}
    />`;
  const draw = {
    hello: () =>
      html`<${Mascot} />
        <${Say} head="Willkommen bei Docuvate">${
          waiting.length
            ? `Im Posteingang ${waiting.length === 1 ? 'liegt' : 'liegen'} ${plural(waiting.length, 'Dokument', 'Dokumente')} ohne Label. Ich schlage Ihnen dafür eine passende Einrichtung vor.`
            : 'Wählen Sie einige Dokumente aus. Ich lese sie und schlage Ihnen eine passende Einrichtung vor.'
        }</${Say}>
        <div class="gs-acts">${waiting.length ? html`<${Btn} kind="primary big" disabled=${scene.busy} onClick=${sortWaiting}>Vorschlag ansehen</${Btn}>` : null}<${Btn} kind=${waiting.length ? 'ghost' : 'primary big'} disabled=${scene.busy} onClick=${() => file.current.click()}>${waiting.length ? 'Andere Dokumente auswählen' : 'Dokumente auswählen'}</${Btn}><${Problem}>${scene.error}</${Problem}></div>
        <div class="gs-else">Ohne Dokumente beginnen. Wofür nutzen Sie Docuvate?${areas(() => hello())}</div>`,
    reading: () => {
      const done = docs.filter((d) => !isOpen(d)).length;
      return html`<${Mascot} small />
        <${Say} head="Ihre Dokumente werden gelesen" />
        <ul class="gs-docs">
          ${docs.map((d) => html`<li key=${d.id} class=${isOpen(d) ? '' : 'ok'}><span>${title(d.filename)}</span><u></u>${isOpen(d) ? null : html`<${Tick} />`}</li>`)}
        </ul>
        <p aria-live="polite">${done} von ${docs.length} gelesen</p>
        ${done ? html`<${Btn} kind="ghost" onClick=${() => (run.hurry = true)}>Mit den gelesenen Dokumenten fortfahren</${Btn}>` : null}`;
    },
    ask: () =>
      html`<${Mascot} />
        <${Say} head="Wofür nutzen Sie Docuvate?">Für diese Dokumente habe ich noch keinen sicheren Vorschlag. Ihre Antwort bestimmt, womit wir beginnen.</${Say}>
        ${areas(ask)}`,
    choose: () =>
      html`<${Choose}
        plan=${scene.plan}
        market=${market}
        nameOf=${nameOf}
        next=${(plan) => propose(plan, scene.back)}
        back=${scene.back}
        skip=${() => leave()}
      />`,
    propose: () => {
      const plan = { ...scene.plan, schemas: scene.plan.schemas.filter((s) => entryOf(s.id)) };
      const set = market.labelSets.find((x) => x.id === plan.labelSet);
      return html`<${Proposal}
        plan=${plan}
        set=${set}
        docs=${docs}
        entryOf=${entryOf}
        nameOf=${nameOf}
        sorts=${onlySorts(plan, have)}
        back=${scene.back}
        choose=${(now) => choose(now, () => propose(now, scene.back))}
        accept=${async (choice, now) => {
          run.changed = true;
          await applySetup(choice, set, market, run.made);
          setScene({
            at: 'finish',
            sorts: onlySorts(plan, have),
            open: plan.unknown?.length ?? 0,
            entries: choice.schemas.map((s) => entryOf(s.id)),
            again: () => propose(now, scene.back),
          });
        }}
      />`;
    },
    finish: () =>
      html`<${Finish}
        docs=${docs}
        entries=${scene.entries}
        sorts=${scene.sorts}
        open=${scene.open}
        leave=${leave}
        undo=${async () => {
          await undoSetup(run.made);
          run.made = record();
          scene.again();
        }}
      />`,
  };
  return html`<div class=${over ? 'gs over' : 'gs'} ref=${root}>
    <header class="gs-top">
      <img src="/favicon.svg" alt="Docuvate" />
      <ol class="gs-steps">
        ${STEPS.map((name, i) => html`<li key=${name} class=${[i < step || step === STEPS.length - 1 ? 'ok' : '', i === step ? 'now' : ''].join(' ')} aria-current=${i === step ? 'step' : null}><i></i><span>${name}</span></li>`)}
      </ol>
      ${step === STEPS.length - 1 ? null : html`<${Btn} kind="sm ghost" onClick=${() => leave()}>Überspringen</${Btn}>`}
    </header>
    <section class="gs-stage" key=${scene?.at}>${scene ? draw[scene.at]() : null}</section>
    <input
      ref=${file}
      type="file"
      multiple
      hidden
      onChange=${(e) => {
        const files = [...e.target.files];
        e.target.value = '';
        read(files);
      }}
    />
  </div>`;
}

/** The same set-up at any time, over the app. */
export function SetupDialog({ offer, workspace, onLeave }) {
  const dialog = useRef(null);
  const leave = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return html`<dialog
    ref=${dialog}
    class="gs-dialog"
    aria-label="Schnelleinrichtung"
    onCancel=${(e) => {
      e.preventDefault();
      leave.current();
    }}
  >
    <${Setup}
      offer=${offer}
      workspace=${workspace}
      onLeave=${(changed) => {
        // Closing gives the focus back to where it was.
        dialog.current.close();
        onLeave(changed);
      }}
      leaveRef=${leave}
    />
  </dialog>`;
}
