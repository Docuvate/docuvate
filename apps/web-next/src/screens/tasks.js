// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Tasks: one after the other, next to the document. */
import { AUTOMATION_LIMITS } from '@docuvate/contracts';
import { Fragment, useEffect, useRef, useState } from 'react';

import { loadDocument } from '../api/workspace.js';
import { DateField } from '../components/dateField.js';
import { Btn, Empty, IconBtn, useKeydown } from '../components/kit.js';
import { Select } from '../components/select.js';
import { Topbar } from '../components/shell.js';
import { BASE, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import {
  fieldText,
  parseDate,
  plural,
  readValue,
  showDate,
  showMoney,
  showNumber,
} from '../lib/values.js';
import { useApp } from '../state/context.js';
import { FIELD_TYPES } from '../state/fieldTypes.js';
import { activeSchemas, isRead, schemaOf } from '../state/model.js';
import { PageWait, useDocumentSource } from './editor/documentSource.js';

/** Address of a task: /tasks/<document>/<field or kind>; tasks without a document use their id. */
export const taskPath = (t) =>
  t.doc ? `tasks/${t.doc.id}/${t.key ?? (t.task ? t.id : t.kind)}` : `tasks/-/${t.id}`;

const shown = (f) =>
  f.bad
    ? f.raw
    : f.type === 'date'
      ? showDate(f.value)
      : f.type === 'currency'
        ? showMoney(f.value, f.cur)
        : f.type === 'decimal'
          ? showNumber(f.value)
          : String(f.value ?? '');
const EXAMPLE = { currency: '84,20 €', decimal: '1.234,56' };
const Key = ({ k }) => html`<kbd>${k}</kbd>`;

export function Tasks({ docId, only }) {
  const { S } = useApp();
  const [skipped, setSkipped] = useState([]);
  const [current, setCurrent] = useState(null);
  const [saving, setSaving] = useState([]);
  const did = useRef(0);
  useEffect(() => {
    if (!docId) return;
    const hit = S.open.find(
      (t) =>
        (docId === '-' ? t.id === only : t.doc?.id === docId) &&
        (!only || [t.key, t.id, t.kind].includes(only))
    );
    if (hit) setCurrent(hit.id);
  }, [docId, only]);
  const queue = [
    ...S.open.filter((t) => !skipped.includes(t.id)),
    ...S.open.filter((t) => skipped.includes(t.id)),
  ];
  const task = queue.find((t) => t.id === current) ?? queue[0];
  const at = queue.indexOf(task);
  const busy = !!task && saving.includes(task.id);
  /** Carries out a decision. A failed one keeps the task; whoever moved on meanwhile stays there. */
  const settle = async (run) => {
    if (busy) return;
    const { id } = task;
    const next = queue[at + 1] ?? queue[at - 1] ?? null;
    setSaving((x) => [...x, id]);
    setCurrent(id);
    const ok = await run();
    setSaving((x) => x.filter((y) => y !== id));
    if (ok === false) return;
    did.current += 1;
    setCurrent((c) => (c === id ? (next?.id ?? null) : c));
  };
  const later = () => {
    const next = queue[at + 1] ?? queue[0];
    setSkipped([...skipped.filter((x) => x !== task.id), task.id]);
    setCurrent(next === task ? null : next.id);
  };
  const move = (d) => queue[at + d] && setCurrent(queue[at + d].id);
  useKeydown((e) => {
    if (!task || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest('input,textarea,[role=combobox],[role=dialog],[role=menu]')) return;
    const k = e.key.toLowerCase();
    if (k === 'arrowdown' || k === 'arrowup') {
      e.preventDefault();
      move(k === 'arrowdown' ? 1 : -1);
    } else if (k === 's') later();
  });
  if (!task)
    return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Aufgaben' }]} /><div class="content ui"><div class="page"><${Empty} icon="circle-check" title=${did.current ? 'Alles erledigt' : 'Keine Aufgaben'}><p>${did.current ? 'Docuvate meldet sich, sobald es wieder etwas nicht sicher weiß.' : 'Docuvate meldet sich, sobald es etwas nicht sicher weiß.'}</p><${Btn} kind="primary" onClick=${() => nav('documents')}>Zu den Dokumenten</${Btn}></${Empty}></div></div></${Fragment}>`;
  const d = task.doc;
  const schema = d && schemaOf(S, d);
  const View = {
    value: ValueTask,
    type: TypeTask,
    dup: DupTask,
    failed: FailedTask,
    automation: AutomationTask,
    agent: AgentTask,
    extension: ExtensionTask,
  }[task.kind];
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Aufgaben' }]} /><div class="content ui qa-c"><div class="qa">
    <nav class="qa-l" aria-label="Aufgaben">${queue.map((t) => html`<button type="button" key=${t.id} aria-current=${t === task ? 'true' : undefined} onClick=${() => setCurrent(t.id)}><b>${t.short}</b><small>${t.sub}${skipped.includes(t.id) ? ' · übersprungen' : ''}</small></button>`)}</nav>
    <div class="qa-d" tabIndex="0" role="region" aria-label="Dokument">${task.kind === 'dup' ? html`<${Pair} key=${task.id} d=${d} />` : d && isRead(d) ? html`<${Evidence} key=${d.id} doc=${d} fieldKey=${task.key} />` : html`<${Empty} icon="file-x" title=${d?.file ?? task.sub} />`}</div>
    <section class="qa-r" data-tour="question" aria-label="Aufgabe" aria-live="polite" aria-busy=${busy}>${d ? html`<small>${d.title}${schema ? ' · ' + schema.name : ''}</small>` : null}
      <${View} key=${task.id} task=${task} settle=${settle} busy=${busy} />
      <div class="qa-f"><${Btn} kind="ghost" onClick=${later} disabled=${queue.length < 2}>Überspringen<${Key} k="S" /></${Btn}>${d ? html`<a href=${BASE + 'doc/' + d.id + (task.key ? '/' + task.key : '')}>Dokument öffnen</a>` : null}<span class="num soft">${at + 1} von ${queue.length}</span></div></section></div></div></${Fragment}>`;
}

/* ---------- one value ---------- */
function ValueTask({ task, settle, busy }) {
  const { S, A } = useApp();
  const { doc, field: f } = task;
  const sf = schemaOf(S, doc)?.fields.find((x) => x.key === f.key);
  const missing = f.st === 'missing';
  const [text, setText] = useState(missing || f.bad ? '' : null);
  const [error, setError] = useState(null);
  const start = () => setText(f.bad ? '' : shown(f));
  const edit = (t) => {
    setText(t);
    setError(null);
  };
  const leave = (e) => {
    if (e.key !== 'Escape') return;
    e.target.blur();
    if (!missing && !f.bad) setText(null);
  };
  const save = () => {
    const r = readValue(f.type, text, f.cur);
    if (r.error) setError(r.error);
    else settle(() => A.decide(doc.id, f.key, 'correct', r.text));
  };
  const confirm = () => settle(() => A.decide(doc.id, f.key, 'confirm'));
  const absent = () => settle(() => A.decide(doc.id, f.key, 'absent'));
  useKeydown((e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.target.closest('input,textarea,[role=combobox],[role=dialog],[role=menu]')) return;
    const k = e.key.toLowerCase();
    if (k === 'enter' && text === null && !e.target.closest('button,a')) {
      e.preventDefault();
      confirm();
    } else if (k === 'e') {
      e.preventDefault();
      start();
    } else if (k === 'n') absent();
  });
  return html`<${Fragment}><h1>${missing ? `Wo steht „${f.label}“?` : f.bad ? `Was ist „${f.label}“?` : `Stimmt „${f.label}“?`}</h1>
    ${missing || f.bad ? null : html`<div class="big num">${shown(f)}</div>`}
    <p class="soft">${missing ? 'Das Schema verlangt diese Angabe, Docuvate hat sie im Dokument nicht gefunden.' : f.bad ? `Docuvate hat „${f.raw}“ gelesen. Das passt nicht zu ${FIELD_TYPES.find((t) => t.id === f.type)?.label ?? 'diesem Feld'}.` : 'Docuvate ist sich hier nicht sicher.'}${sf?.desc ? ' ' + sf.desc : ''}</p>
    ${
      text !== null
        ? html`<form
            onSubmit=${(e) => {
              e.preventDefault();
              save();
            }}
          >
            <label class="field"
              ><span>${f.label} (${FIELD_TYPES.find((t) => t.id === f.type)?.label ?? 'Text'})</span
              >${
                f.type === 'date'
                  ? html`<${DateField}
                      label=${f.label}
                      value=${parseDate(text)}
                      error=${error}
                      set=${(_, t) => edit(t)}
                      autoFocus
                      onKeyDown=${leave}
                    />`
                  : html`<input
                        autofocus
                        aria-invalid=${!!error}
                        value=${text}
                        placeholder=${EXAMPLE[f.type] ?? ''}
                        onChange=${(e) => edit(e.target.value)}
                        onKeyDown=${leave}
                      />${error ? html`<small class="err" role="alert">${error}</small>` : null}`
              }</label
            >
            <div class="btns">
              <${Btn} kind="primary" type="submit" disabled=${busy}>Speichern</${Btn}>${missing || f.bad ? null : html`<${Btn} onClick=${() => setText(null)}>Abbrechen</${Btn}>`}
            </div>
          </form>`
        : html`<div class="btns col"><${Btn} kind="primary" disabled=${busy} onClick=${confirm}>Ja, stimmt<${Key} k="Enter" /></${Btn}><${Btn} onClick=${start}>Ändern<${Key} k="E" /></${Btn}></div>`
    }
    <div class="btns col"><${Btn} disabled=${busy} onClick=${absent}>Steht nicht drin<${Key} k="N" /></${Btn}></div></${Fragment}>`;
}

/* ---------- kind of document ---------- */
function TypeTask({ task, settle, busy }) {
  const { S, A } = useApp();
  const d = task.doc;
  // Suggestions are part of the single document, not of the list.
  useEffect(() => {
    if (!d.suggestions) A.reload(d.id).catch(() => {});
  }, [d.id]);
  const options = activeSchemas(S).filter((s) => s.assign.labelIds.length);
  const likely = (d.suggestions ?? [])
    .flatMap((x) => options.find((s) => s.assign.labelIds.includes(x.id)) ?? [])
    .filter((s, i, all) => all.indexOf(s) === i)
    .slice(0, 3);
  const rest = options.filter((s) => !likely.includes(s));
  const choose = (id) => settle(() => A.setSchema(d.id, id));
  const waiting = S.open.filter((t) => t.kind === 'type').length;
  return html`<${Fragment}><h1>Welche Dokumentart ist das?</h1><p class="soft">${likely.length ? 'Danach liest Docuvate die passenden Angaben heraus.' : 'Docuvate hat kein passendes Schema erkannt.'}</p>
    <div class="btns col">${likely.map((s, i) => html`<${Btn} key=${s.id} kind=${i ? '' : 'primary'} icon=${s.icon} disabled=${busy} onClick=${() => choose(s.id)}>${s.name}</${Btn}>`)}
    ${
      rest.length
        ? html`<${Select}
            aria-label="Anderes Schema"
            placeholder=${likely.length ? 'Etwas anderes …' : 'Schema wählen …'}
            disabled=${busy}
            set=${choose}
            options=${rest.map((s) => [s.id, s.name])}
          />`
        : null
    }
    <${Btn} disabled=${busy} onClick=${() => settle(() => A.fileOnly(d.id))}>Nur ablegen, keine Angaben lesen</${Btn}></div>
    ${waiting > 1 ? html`<div class="btns col"><${Btn} kind="ghost" icon="list-checks" disabled=${busy} onClick=${() => nav('tasks/sort')}>Alle ${waiting} in einer Liste zuordnen</${Btn}></div>` : null}</${Fragment}>`;
}

/* ---------- duplicate ---------- */
function DupTask({ task, settle, busy }) {
  const { S, A } = useApp();
  const set = S.dupSets.find((x) => x.setId === task.doc.dupSet);
  if (!set) return null;
  return html`<${Fragment}><h1>Ist das dasselbe Dokument?</h1><p class="soft">Der Inhalt von ${plural(set.documents.length, 'Dokument', 'Dokumenten')} ist zu ${set.similarityPercent} % gleich. Bis Sie antworten, zählen die neueren nirgends mit.</p>
    <div class="btns col"><${Btn} kind="primary" disabled=${busy} onClick=${() => settle(() => A.resolveDup(set.setId, 'archive'))}>Ja, nur das neueste behalten</${Btn}><${Btn} disabled=${busy} onClick=${() => settle(() => A.resolveDup(set.setId, 'dismiss'))}>Nein, alle behalten</${Btn}></div>
    <p class="soft">Ältere Exemplare werden archiviert, nicht gelöscht.</p></${Fragment}>`;
}
function Pair({ d }) {
  const { S } = useApp();
  const set = S.dupSets.find((x) => x.setId === d.dupSet);
  const members = [...(set?.documents ?? [])]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(0, 2);
  // The list holds one document per duplicate set; the other one is loaded for the comparison.
  const [others, setOthers] = useState({});
  const unlisted = members
    .map((m) => m.documentId)
    .filter((id) => !S.docs.some((x) => x.id === id));
  useEffect(() => {
    for (const id of unlisted)
      loadDocument(id, S.schemas)
        .then((doc) => setOthers((o) => ({ ...o, [id]: doc })))
        .catch(() => {});
  }, [unlisted.join(',')]);
  return html`<div class="two">
    ${members.map((m, i) => {
      const doc = S.docs.find((x) => x.id === m.documentId) ?? others[m.documentId];
      return html`<figure key=${m.documentId}>
        <figcaption>
          <b>${doc?.title ?? (m.title || m.filename)}</b
          ><small
            >${i ? 'Neuer' : 'Schon da'} · importiert am
            ${showDate(m.createdAt.slice(0, 10))}</small
          >
        </figcaption>
        ${doc ? html`<${Evidence} doc=${doc} />` : null}
      </figure>`;
    })}
  </div>`;
}

/* ---------- not readable ---------- */
function FailedTask({ task, settle, busy }) {
  const { A } = useApp();
  const d = task.doc;
  return html`<${Fragment}><h1>Diese Datei konnte nicht gelesen werden</h1><p class="soft">${d.note ?? 'Versuchen Sie es noch einmal oder laden Sie die Datei neu hoch.'}</p>
    <div class="btns col"><${Btn} kind="primary" disabled=${busy} onClick=${() => settle(() => A.retry(d.id))}>Noch einmal versuchen</${Btn}><a class="btn" href=${`/api/v1/documents/${d.id}/content`} download=${d.file}>Original herunterladen</a><${Btn} kind="danger" onClick=${() => A.askDeleteDocs([d.id])}>Dokument löschen</${Btn}></div></${Fragment}>`;
}

/* ---------- question of an automation ---------- */
function AutomationTask({ task, settle, busy }) {
  const { A } = useApp();
  const t = task.task;
  const reply = (i) => {
    const { action } = t.answers[i];
    const run = async () => {
      const ok = await A.answerTask(t, i);
      if (ok && action === 'open') nav('doc/' + t.documentId);
      if (ok && action === 'delete') await A.forgetDoc(t.documentId);
      return ok;
    };
    if (action === 'delete')
      A.ask(
        `„${t.documentTitle}“ löschen?`,
        'Das Dokument und alle daraus gelesenen Werte werden gelöscht.',
        () => settle(run)
      );
    else settle(run);
  };
  useKeydown((e) => {
    if (e.key !== 'Enter' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest('button,a,input,textarea,[role=combobox],[role=dialog],[role=menu]'))
      return;
    e.preventDefault();
    reply(0);
  });
  return html`<${Fragment}><h1>${t.text}</h1><p class="soft">Fragt die Automation <a href=${BASE + 'automation/' + t.sourceId}>${t.sourceName}</a>.</p><div class="btns col">${t.answers.map((a, i) => html`<${Btn} key=${i} kind=${i ? '' : 'primary'} disabled=${busy} onClick=${() => reply(i)}>${a.label}${i ? null : html`<${Key} k="Enter" />`}</${Btn}>`)}</div></${Fragment}>`;
}

/* ---------- task of an extension ---------- */
/** Without the Enter key: an approval should not happen in passing. */
function ExtensionTask({ task, settle, busy }) {
  const { A } = useApp();
  const t = task.task;
  const [asked, setAsked] = useState(null); // index of the answer that waits for its reason
  const [note, setNote] = useState('');
  const reply = (i) => settle(() => A.answerTask(t, i, note.trim() || undefined));
  const values = (task.doc?.fields ?? []).filter((f) => fieldText(f));
  return html`<${Fragment}><h1>${t.text}</h1>${t.result ? html`<p class="soft">${t.result}</p>` : null}
    ${values.length ? html`<dl class="kv">${values.map((f) => html`<${Fragment} key=${f.key}><dt>${f.label}</dt><dd class="num">${fieldText(f)}</dd></${Fragment}>`)}</dl>` : null}
    ${
      asked === null
        ? html`<div class="btns col">
            ${t.answers.map((a, i) => html`<${Btn} key=${i} kind=${i ? '' : 'primary'} disabled=${busy} onClick=${() => (a.note ? setAsked(i) : reply(i))}>${a.label}${a.note ? ' …' : ''}</${Btn}>`)}
          </div>`
        : html`<form
            onSubmit=${(e) => {
              e.preventDefault();
              reply(asked);
            }}
          >
            <label class="field"
              ><span>Grund</span
              ><textarea
                rows="3"
                required
                autofocus
                maxlength=${AUTOMATION_LIMITS.textMax}
                value=${note}
                onChange=${(e) => setNote(e.target.value)}
              ></textarea>
            </label>
            <div class="btns col">
              <${Btn} kind="primary" type="submit" disabled=${busy || !note.trim()}>${t.answers[asked].label}</${Btn}><${Btn} onClick=${() => setAsked(null)}>Abbrechen</${Btn}>
            </div>
          </form>`
    }</${Fragment}>`;
}

/* ---------- result of an agent ---------- */
function AgentTask({ task, settle, busy }) {
  const { A } = useApp();
  const t = task.task;
  const accept = () => settle(() => A.decideAgentJob(t, true));
  useKeydown((e) => {
    if (e.key !== 'Enter' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest('button,a,input,textarea,[role=combobox],[role=dialog],[role=menu]'))
      return;
    e.preventDefault();
    accept();
  });
  return html`<${Fragment}><h1>Ist das Ergebnis in Ordnung?</h1><p class="soft"><a href=${BASE + 'agent/' + t.sourceId}>${t.sourceName}</a> hatte den Auftrag: ${t.text}</p><div class="res-t">${t.result || 'Der Agent hat keinen Text geliefert.'}</div>
    <div class="btns col"><${Btn} kind="primary" disabled=${busy} onClick=${accept}>Übernehmen<${Key} k="Enter" /></${Btn}><${Btn} icon="copy" onClick=${() => A.copy(t.result ?? '', 'Text')}>Text kopieren</${Btn}><${Btn} disabled=${busy} onClick=${() => settle(() => A.decideAgentJob(t, false))}>Verwerfen</${Btn}></div></${Fragment}>`;
}

/** The real page that holds a value, scrolled to it. */
export function Evidence({ doc, fieldKey }) {
  const [page, setPage] = useState(1);
  const src = useDocumentSource(doc, page);
  const box = fieldKey ? src.objs.find((o) => o.type === 'field' && o.key === fieldKey) : null;
  const hit = useRef(null);
  useEffect(() => {
    if (box) setPage(box.page);
  }, [fieldKey, box?.page]);
  useEffect(() => {
    // Only the document moves; the page around it, with the question, stays where it is.
    const view = hit.current?.closest('.qa-d,.pane');
    if (!view || view.scrollHeight <= view.clientHeight) return;
    const at = hit.current.getBoundingClientRect().top - view.getBoundingClientRect().top;
    view.scrollTop += at - view.clientHeight / 2;
  }, [fieldKey, box?.page, page, !!src.img]);
  const ratio = src.img?.ratio ?? 1.414;
  return html`<${Fragment}><div class="page-v" style=${{ aspectRatio: `1 / ${ratio}` }}>${src.img ? html`<img src=${src.img.src} alt=${`${doc.title}, Seite ${page}`} draggable="false" />` : html`<${PageWait} doc=${doc} status=${src.status} />`}${box && box.page === page ? html`<div class="hit" ref=${hit} style=${{ left: box.x * 100 + '%', top: box.y * 100 + '%', width: box.w * 100 + '%', height: box.h * 100 + '%' }}></div>` : null}</div>
    ${src.count > 1 ? html`<div class="pgs"><${IconBtn} n="chevron-left" label="Vorige Seite" disabled=${page < 2} onClick=${() => setPage(page - 1)} /><span class="num">Seite ${page} von ${src.count}</span><${IconBtn} n="chevron-right" label="Nächste Seite" disabled=${page >= src.count} onClick=${() => setPage(page + 1)} /></div>` : null}</${Fragment}>`;
}
