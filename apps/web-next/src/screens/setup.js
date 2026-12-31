// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Guided set-up with the mascot: documents, proposal, done. It opens in front of the app on a
 * person's first start and later from the mascot. Nothing but the uploads is created before the
 * person agrees. */
import { useEffect, useId, useRef, useState } from 'react';

import { uploadFile } from '../api/actions.js';
import { api } from '../api/client.js';
import { applySetup, record, undoSetup } from '../api/setup.js';
import { Btn } from '../components/kit.js';
import { Select } from '../components/select.js';
import { Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { useFileDrop } from '../lib/useFileDrop.js';
import { plural } from '../lib/values.js';
import {
  adopted,
  areaPlan,
  chosen,
  emptyPlan,
  extended,
  highlights,
  isNewKind,
  kinds,
  list,
  longDate,
  mark,
  moveDocs,
  nextPayment,
  onlySorts,
  ownKinds,
  proposedPlan,
  templateOptions,
  title,
  unsorted,
  withKinds,
} from '../state/setup.js';
import { STARTERS } from '../state/starters.js';
import { loadMarketplace } from './marketplace.js';
import { Evidence } from './tasks.js';

const STEPS = ['Dokumente', 'Vorschlag', 'Fertig'];
const STEP_OF = { hello: 0, reading: 0, ask: 0, propose: 1, finish: 2 };
const POLL_MS = 1200;
/** As many documents as the API takes for one proposal. */
const MAX_PROPOSAL = 50;
const isOpen = (doc) => ['uploaded', 'queued', 'extracting'].includes(doc.status);
const readable = (doc) => !isOpen(doc) && doc.status !== 'failed';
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
function Choose({ plan, market, labelOf, next, back, skip, draft }) {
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
  const chosenNow = () => withKinds(plan, [...ids], [...own], labelOf);
  // Whoever leaves over the steps at the top keeps what is chosen here.
  useEffect(() => {
    draft.current = n ? chosenNow() : null;
    return () => {
      draft.current = null;
    };
  }, [ids, own]);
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
    <div class="gs-acts gs-stick"><${Btn} kind="primary big" disabled=${!n} onClick=${() => next(chosenNow())}>${n ? `Mit ${plural(n, 'Dokumentart', 'Dokumentarten')} fortfahren` : 'Weiter'}</${Btn}>
      <div class="gs-pick">${back && html`<${Btn} kind="ghost" onClick=${back}>Zurück</${Btn}>`}<${Btn} kind="ghost" onClick=${skip}>Ohne Vorlage beginnen</${Btn}></div>
    </div>`;
}

/** A document of the proposal: its name shows the page, the field beside it moves it. */
function DocRow({ doc, kind, options, move, busy, fresh }) {
  const [open, setOpen] = useState(false);
  const page = useId();
  const name = title(doc.filename);
  return html`<li data-doc=${doc.id} class=${fresh ? 'new' : ''}>
    <button
      type="button"
      class="lnk"
      aria-expanded=${open}
      aria-controls=${open ? page : undefined}
      onClick=${() => setOpen(!open)}
    >
      ${name}
    </button>
    <${Select}
      aria-label=${`Dokumentart: ${name}`}
      value=${kind}
      disabled=${busy}
      set=${move}
      options=${options}
    />
    ${open ? html`<div class="gs-page" id=${page}><${Evidence} doc=${{ id: doc.id, title: name, file: doc.filename, mime: doc.mimeType, state: 'ready', fields: [], api: doc }} /></div>` : null}
  </li>`;
}

/** Short at first; every detail and every choice is one click away. */
function Proposal({
  plan,
  setPlan,
  set,
  docs,
  own,
  market,
  entryOf,
  nameOf,
  labelOf,
  sorts,
  open,
  setOpen,
  again,
  busy,
  choose,
  accept,
  back,
}) {
  const { off } = plan;
  const [error, setError] = useState(null);
  const [moved, setMoved] = useState(null);
  const body = useRef(null);
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open && !wasOpen.current)
      body.current.querySelector('input, button').focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    if (!moved) return;
    // When more documents of the group are left, the person stays there to go on.
    const next = body.current.querySelector('.gs-next button');
    if (next) return next.focus({ preventScroll: true });
    // Otherwise the keyboard and the eye go along to the new place.
    const row = body.current.querySelector(`[data-doc="${moved.ids[0]}"]`);
    row?.querySelector('.select').focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'nearest' });
  }, [moved]);
  const choice = chosen(plan, set, labelOf);
  const flip = (key) => (on) => setPlan({ ...plan, off: flipped(off, key, !on) });
  const move = (ids, from, to) => {
    setPlan(moveDocs(plan, ids, to || null, labelOf));
    setMoved({ ids, from, to });
  };
  const usable = docs.filter(readable);
  const placed = new Set(plan.schemas.flatMap((s) => s.documentIds));
  const left = usable.filter((d) => !placed.has(d.id));
  const here = plan.schemas.map((s) => s.id);
  const options = [
    ['', 'Im Posteingang lassen'],
    { group: 'In diesem Vorschlag', options: here.map((id) => [id, nameOf(id)]) },
    {
      group: 'Ihre Dokumentarten',
      options: own.filter((k) => !here.includes(k.id)).map((k) => [k.id, k.name]),
    },
    ...templateOptions(market, new Set([...here, ...own.map((k) => k.id)])),
  ];
  const rows = (list, kind) =>
    list.map(
      (d) =>
        html`<${DocRow}
          key=${d.id}
          doc=${d}
          kind=${kind}
          options=${options}
          busy=${busy}
          fresh=${moved?.ids.includes(d.id)}
          move=${(to) => move([d.id], kind, to)}
        />`
    );
  // Sorting creates nothing, so there is nothing to list.
  const extras = sorts
    ? []
    : [
        choice.folders.length && plural(choice.folders.length, 'Ordner', 'Ordner'),
        choice.labels.length && plural(choice.labels.length, 'Label', 'Labels'),
      ].filter(Boolean);
  const docsOf = (s) => docs.filter((d) => s.documentIds.includes(d.id));
  const assigns = choice.schemas.some((s) => s.documentIds.length);
  const captures = (id) => {
    const names = highlights(entryOf(id)).map((x) => `„${x}“`);
    return `Erfasst unter anderem ${list(names)}.`;
  };
  /** Often a whole group was taken for the wrong kind: the others follow with one click. */
  const others = (s) => {
    if (!moved?.from || moved.from !== s.id || !moved.to || !s.documentIds.length) return null;
    const n = s.documentIds.length;
    return html`<div class="gs-next"><small>Ein Dokument steht jetzt bei „${nameOf(moved.to)}“.</small><${Btn} disabled=${busy} onClick=${() => move(s.documentIds, null, moved.to)}>${n === 1 ? 'Auch das andere Dokument verschieben' : `Auch die anderen ${n} Dokumente verschieben`}</${Btn}></div>`;
  };
  const go = async () => {
    setError(null);
    try {
      await accept(choice);
    } catch (e) {
      setError(e.message);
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
            ${sorts ? null : html`<p class="gs-why"><b>Warum dieser Schritt?</b> Docuvate weiß dadurch, welche Angaben für Sie wichtig sind. So kann es Dokumente zuordnen und an Fristen erinnern.</p>`}
            <div class="gs-plan"><h2>Dokumentarten</h2>
              ${usable.length ? html`<small>Passt eine Dokumentart nicht, wählen Sie neben dem Dokument die richtige.</small>` : null}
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
                        ? html`<ul class="gs-rows" aria-label=${`Dokumente für ${nameOf(s.id)}`}>
                              ${rows(docsOf(s), s.id)}
                            </ul>
                            ${others(s)}`
                        : null
                    }
                  </li>`
              )}</ul>
              ${
                left.length
                  ? html`<h2>Im Posteingang</h2>
                      <small>Diese Dokumente werden nicht zugeordnet.</small>
                      <ul class="gs-rows" aria-label="Dokumente, die im Posteingang bleiben">
                        ${rows(left, '')}
                      </ul>`
                  : null
              }
              <p class="gs-said" role="status">${moved ? (moved.to ? `Zugeordnet zu „${nameOf(moved.to)}“.` : 'Bleibt im Posteingang.') : ''}</p>
              <${Btn} disabled=${busy} onClick=${choose}>Weitere Dokumentarten auswählen</${Btn}>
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
    ${left.length && !open ? html`<p class="gs-why">${plural(left.length, 'Dokument', 'Dokumente')} ${left.length === 1 ? 'ist keiner Dokumentart zugeordnet und bleibt' : 'sind keiner Dokumentart zugeordnet und bleiben'} im Posteingang.</p>` : null}
    <div class="gs-acts">
      <${Btn} kind="primary big" disabled=${busy || !(sorts ? assigns : choice.schemas.length + choice.labels.length + choice.folders.length)} onClick=${go}>${busy ? (sorts ? 'Wird zugeordnet …' : 'Wird eingerichtet …') : error ? 'Erneut versuchen' : again ? 'Änderungen übernehmen' : sorts ? 'Dokumente zuordnen' : 'Einrichtung übernehmen'}</${Btn}>
      <${Problem}>${error}</${Problem}>
      ${open ? null : html`<${Btn} kind="ghost" onClick=${() => setOpen(true)}>Details ansehen und anpassen</${Btn}>`}
      ${back && html`<${Btn} kind="ghost" onClick=${back}>Zurück</${Btn}>`}
    </div>`;
}

function Finish({ docs, entries, sorts, open, leave, undo, busy }) {
  const [next, setNext] = useState(null);
  const [error, setError] = useState(null);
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
    setError(null);
    try {
      await undo();
    } catch (e) {
      setError(e.message);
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
      <${Problem}>${error}</${Problem}>
      <${Btn} kind="ghost" disabled=${busy} onClick=${back}>${sorts ? 'Zuordnung' : 'Einrichtung'} rückgängig machen</${Btn}>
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
  // The proposal with all choices. It stays while a person moves between the steps.
  const [plan, setPlan] = useState(null);
  const [details, setDetails] = useState(null);
  const [busy, setBusy] = useState(false);
  // What has been carried out: the mark of its plan and what the last page says about it.
  const [done, setDone] = useState(null);
  const file = useRef(null);
  const root = useRef(null);
  const draft = useRef(null);
  // What the running steps share; none of it is drawn.
  const run = useRef({ alive: true, changed: false, hurry: false, made: record() }).current;
  const step = scene?.at === 'choose' ? (plan ? 1 : 0) : (STEP_OF[scene?.at] ?? 0);
  // As they were when it opened: what it creates itself does not change what it says.
  const [own] = useState(() =>
    ownKinds(workspace.schemas, new Map(workspace.tags.map((t) => [t.id, t.name])))
  );
  const [have] = useState(() => new Set([...adopted(workspace.schemas), ...own.map((k) => k.id)]));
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
  const choose = (from, back) => show({ at: 'choose', from, back });
  const propose = (next, back) => {
    setPlan(next);
    return show({ at: 'propose', back });
  };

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
    if (now.length === docs.length) return hello(failed.message);
    while (run.alive && !run.hurry && now.some(isOpen)) {
      await wait(POLL_MS);
      put(await fresh(now));
    }
    if (run.alive) await suggest(now);
  };
  /** The proposal for documents that have been read. */
  const suggest = async (found) => {
    // What is in the proposal already has its place.
    const known = plan ? docs.filter(readable).map((d) => d.id) : [];
    const documentIds = found
      .filter((d) => readable(d) && !known.includes(d.id))
      .slice(0, MAX_PROPOSAL)
      .map((d) => d.id);
    try {
      if (!documentIds.length && plan) return await propose(plan);
      const made = await api('/setup/proposals', { method: 'POST', body: { documentIds } });
      if (plan) return await propose(extended(plan, made));
      if (made.schemas.length) return await propose(proposedPlan(made));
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

  const entryOf = (id) => own.find((k) => k.id === id) ?? market.schemas.find((x) => x.id === id);
  const nameOf = (id) => entryOf(id)?.name ?? id;
  const labelOf = (id) => entryOf(id)?.label ?? nameOf(id);
  /** Carries out the plan. Whoever comes back and changes it starts from before. */
  const accept = async (choice, set) => {
    if (done?.mark === mark(plan)) return setScene({ at: 'finish' });
    setBusy(true);
    try {
      run.changed = true;
      if (done) await takeBack();
      await applySetup(choice, set, market, run.made);
      const placed = choice.schemas.flatMap((s) => s.documentIds);
      setDone({
        mark: mark(plan),
        sorts: onlySorts(plan, have),
        open: docs.filter((d) => readable(d) && !placed.includes(d.id)).length,
        entries: choice.schemas.map((s) => entryOf(s.id)),
      });
      setScene({ at: 'finish' });
    } finally {
      setBusy(false);
    }
  };
  const takeBack = async () => {
    await undoSetup(run.made);
    run.made = record();
    setDone(null);
  };
  const steps = [
    { can: step > 0, go: () => hello() },
    { can: !!plan, go: () => propose(draft.current ?? plan) },
    // Changes have to be agreed to first.
    { can: !!done && done.mark === (plan && mark(plan)), go: () => setScene({ at: 'finish' }) },
  ].map(({ can, go }, i) => ({
    can:
      can &&
      (i !== step || scene?.at === 'choose') &&
      !busy &&
      !['reading', undefined].includes(scene?.at) &&
      !scene.busy,
    go: () => {
      if (draft.current) setPlan(draft.current);
      go();
    },
  }));
  const areas = (back) =>
    html`<${Areas}
      pick=${(plan) => propose(plan, back)}
      other=${() => choose(emptyPlan(), back)}
    />`;
  const draw = {
    hello: () => {
      const first = !!plan || waiting.length > 0;
      return html`<${Mascot} small=${!!plan} />
        <${Say} head=${plan && docs.length ? 'Ihre Dokumente' : 'Willkommen bei Docuvate'}>${
          plan && docs.length
            ? `Der Vorschlag umfasst ${plural(docs.length, 'Dokument', 'Dokumente')}. Sie können weitere hinzufügen.`
            : waiting.length
              ? `Im Posteingang ${waiting.length === 1 ? 'liegt' : 'liegen'} ${plural(waiting.length, 'Dokument', 'Dokumente')} ohne Label. Ich schlage Ihnen dafür eine passende Einrichtung vor.`
              : 'Wählen Sie einige Dokumente aus. Ich lese sie und schlage Ihnen eine passende Einrichtung vor.'
        }</${Say}>
        ${
          plan && docs.length
            ? html`<ul class="gs-docs">
                ${docs.map((d) => html`<li key=${d.id} class="ok"><span>${title(d.filename)}</span><u></u><${Tick} /></li>`)}
              </ul>`
            : null
        }
        <div class="gs-acts">${first ? html`<${Btn} kind="primary big" disabled=${scene.busy} onClick=${plan ? () => propose(plan) : sortWaiting}>${plan ? 'Weiter zum Vorschlag' : 'Vorschlag ansehen'}</${Btn}>` : null}<${Btn} kind=${first ? 'ghost' : 'primary big'} disabled=${scene.busy} onClick=${() => file.current.click()}>${plan && docs.length ? 'Weitere Dokumente hinzufügen' : first ? 'Andere Dokumente auswählen' : 'Dokumente auswählen'}</${Btn}><${Problem}>${scene.error}</${Problem}></div>
        ${plan && docs.length ? null : html`<div class="gs-else">Ohne Dokumente beginnen. Wofür nutzen Sie Docuvate?${areas(() => hello())}</div>`}`;
    },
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
        plan=${scene.from}
        market=${market}
        labelOf=${labelOf}
        draft=${draft}
        next=${(next) => propose(next, scene.back)}
        back=${scene.back}
        skip=${() => leave()}
      />`,
    propose: () => {
      const known = { ...plan, schemas: plan.schemas.filter((s) => entryOf(s.id)) };
      const set = market.labelSets.find((x) => x.id === plan.labelSet);
      const sorts = onlySorts(known, have);
      return html`<${Proposal}
        plan=${known}
        setPlan=${setPlan}
        set=${set}
        docs=${docs}
        own=${own}
        market=${market}
        entryOf=${entryOf}
        nameOf=${nameOf}
        labelOf=${labelOf}
        sorts=${sorts}
        open=${details ?? sorts}
        setOpen=${setDetails}
        again=${!!done}
        busy=${busy}
        back=${scene.back}
        choose=${() => choose(known, () => propose(known, scene.back))}
        accept=${(choice) => accept(choice, set)}
      />`;
    },
    finish: () =>
      html`<${Finish}
        docs=${docs}
        entries=${done.entries}
        sorts=${done.sorts}
        open=${done.open}
        busy=${busy}
        leave=${leave}
        undo=${async () => {
          setBusy(true);
          try {
            await takeBack();
            setScene({ at: 'propose' });
          } finally {
            setBusy(false);
          }
        }}
      />`,
  };
  return html`<div class=${over ? 'gs over' : 'gs'} ref=${root}>
    <header class="gs-top">
      <img src="/favicon.svg" alt="Docuvate" />
      <ol class="gs-steps">
        ${STEPS.map(
          (name, i) =>
            html`<li
              key=${name}
              class=${[i < step || step === STEPS.length - 1 ? 'ok' : '', i === step ? 'now' : ''].join(' ')}
              aria-current=${i === step ? 'step' : null}
            >
              <button type="button" disabled=${!steps[i].can} onClick=${steps[i].go}>
                <i></i><span>${name}</span>
              </button>
            </li>`
        )}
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
