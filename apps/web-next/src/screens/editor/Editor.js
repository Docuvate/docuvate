// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Document editor. */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { api } from '../../api/client.js';
import { Badge, Btn, IconBtn, Seg, useKeydown } from '../../components/kit.js';
import { Select } from '../../components/select.js';
import { StateBadge, ValState, fmtVal } from '../../components/ui.js';
import { NoPreviewError, loadLayout, loadPages } from '../../editor/documentLayout.js';
import { boxOf, dragBox, overlap } from '../../editor/geometry.js';
import { buildObjects, pageText } from '../../editor/objects.js';
import {
  dismissObject,
  editCell,
  loadRegions,
  regionToDismissed,
  regionToObject,
  removeObject,
  restoreObject,
  saveObject,
} from '../../editor/regions.js';
import { pct, uid } from '../../lib/format.js';
import { BASE, Icon, html } from '../../lib/html.js';
import { nav } from '../../lib/router.js';
import { usePersisted } from '../../lib/store.js';
import { useApp } from '../../state/context.js';
import { STAGES } from '../../state/fieldTypes.js';
import { documentsPath, needsLook } from '../../state/model.js';
import { SCHEMAS } from '../../state/workspace.js';
import { LabelChips, LabelField, SchemaField } from './fields.js';
import { Inspector } from './Inspector.js';
import { MlSuggestions } from './MlSuggestions.js';
import { Outline, Thumbs } from './Outline.js';
import { TYPE_COLOR, TYPE_NAME } from './types.js';

/* ---------- document editor ---------- */
const PW = 600;
const CORNERS = ['nw', 'ne', 'sw', 'se'];

/* The real original and its structure: pages rendered from the stored file, objects from the
 * layout IR plus located field values. One geometry (page-relative 0..1) for render, hit test and
 * editing. */
export function useDocumentSource(doc, page, dismissed) {
  const [src, setSrc] = useState({ status: 'loading', count: doc.pages || 1 });
  const [ir, setIr] = useState(null);
  const [img, setImg] = useState(null);
  const pagesRef = useRef(null);
  // Office files get their page view during the analysis, so a new preview loads the pages again.
  const preview = !!doc.api?.previewAvailable;
  useEffect(() => {
    let alive = true;
    pagesRef.current = null;
    setSrc((s) => ({ ...s, status: 'loading' }));
    loadPages(doc)
      .then((pages) => {
        if (!alive) return;
        pagesRef.current = pages;
        setSrc({ status: 'ready', count: pages.count });
      })
      .catch(
        (e) =>
          alive &&
          setSrc((s) => ({ ...s, status: e instanceof NoPreviewError ? 'no-preview' : 'error' }))
      );
    return () => {
      alive = false;
    };
  }, [doc.id, preview]);
  // The recognized layout arrives with the analysis; the pages stay on screen.
  const analysed = !['uploaded', 'queued', 'processing'].includes(doc.state);
  useEffect(() => {
    let alive = true;
    loadLayout(doc.id).then((next) => alive && setIr(next));
    return () => {
      alive = false;
    };
  }, [doc.id, analysed]);
  const objs = useMemo(() => buildObjects(ir, doc, dismissed), [ir, doc.fields, dismissed]);
  useEffect(() => {
    let alive = true;
    const pages = pagesRef.current;
    if (!pages) return undefined;
    pages
      .page(page)
      .then((p) => alive && setImg(p))
      .catch(() => alive && setImg(null));
    return () => {
      alive = false;
    };
  }, [src.status, page, doc.id]);
  const thumb = useCallback((n) => pagesRef.current.thumb(n), [src.status, doc.id]);
  return { ...src, ir, objs, img, thumb };
}

export const PageWait = ({ doc, status }) =>
  html`<div class="pg-wait">${status === 'loading' || status === 'ready' ? 'Seite wird geladen …' : html`<div style=${{ textAlign: 'center' }}><p style=${{ margin: '0 0 var(--dv-space-xs)' }}>${status === 'no-preview' ? 'Für diese Datei gibt es noch keine Seitenansicht.' : 'Das Original konnte nicht geladen werden.'}</p><a class="btn sm" href=${`/api/v1/documents/${doc.id}/content`} download=${doc.file}><${Icon} n="download" s=${14} />Original herunterladen</a></div>`}</div>`;

export function Editor({ docId, focusKey }) {
  const { S, A } = useApp();
  const doc = S.docs.find((d) => d.id === docId);
  const [pg, setPg] = useState(1);
  const [dismissed, setDismissed] = useState([]); // recognized objects someone has deleted
  const source = useDocumentSource(doc, pg, dismissed);
  const PH = PW * (source.img?.ratio || 1.414);
  const items = pageText(source.ir, pg);
  // Manual structure: persisted as regions (corrections), never overwritten by analysis.
  const [manual, setManualState] = useState([]);
  const manualRef = useRef([]);
  const dismissedRef = useRef([]);
  dismissedRef.current = dismissed;
  const writes = useRef(Promise.resolve()); // box changes on their way to the server, in order
  const setManual = (fn) => {
    manualRef.current = typeof fn === 'function' ? fn(manualRef.current) : fn;
    setManualState(manualRef.current);
  };
  const [saving, setSaving] = useState(0); // pending region writes; shown in the status bar
  const labelOf = (k) =>
    doc.fields.find((f) => f.key === k)?.label ||
    SCHEMAS.find((x) => x.id === doc.schema)?.fields.find((f) => f.key === k)?.name ||
    k;
  useEffect(() => {
    let alive = true;
    loadRegions(doc.id)
      .then((rs) => {
        if (!alive) return;
        setManual(rs.map((r) => regionToObject(r, labelOf)).filter(Boolean));
        setDismissed(rs.map(regionToDismissed).filter(Boolean));
      })
      .catch(() => alive && A.toast('Manuelle Struktur konnte nicht geladen werden.'));
    return () => {
      alive = false;
    };
  }, [doc.id]);
  const [hist, setHist] = useState({ past: [], future: [] });
  // A manual object replaces the recognized one it covers (same field, or the same area).
  const allObjs = useMemo(
    () => [
      ...source.objs.filter(
        (a) =>
          !manual.some((m) =>
            a.type === 'field' ? m.type === 'field' && m.key === a.key : overlap(a, m) > 0.6
          )
      ),
      ...manual,
    ],
    [source.objs, manual]
  );
  const objs = allObjs.filter((o) => o.page === pg);
  const current = (id) => manualRef.current.find((m) => m.id === id);
  async function persist(o, shownBox) {
    setSaving((n) => n + 1);
    try {
      const r = await saveObject(doc.id, o);
      const next = r ? { ...regionToObject(r, labelOf), id: o.id, ...shownBox?.() } : o;
      setManual((ms) =>
        ms.some((m) => m.id === o.id) ? ms.map((m) => (m.id === o.id ? next : m)) : [...ms, next]
      );
      if (o.type === 'field') A.reload(doc.id).catch(() => {});
      return next;
    } catch (e) {
      A.toast('Nicht gespeichert: ' + e.message);
      throw e;
    } finally {
      setSaving((n) => n - 1);
    }
  }
  async function unpersist(o) {
    if (!o) return;
    setSaving((n) => n + 1);
    try {
      await removeObject(doc.id, o);
      setManual((ms) => ms.filter((m) => m.id !== o.id));
      if (o.type === 'field') A.reload(doc.id).catch(() => {});
    } catch (e) {
      A.toast('Nicht gelöscht: ' + e.message);
      throw e;
    } finally {
      setSaving((n) => n - 1);
    }
  }
  // Recognized objects are not part of the document's own structure: deleting one stores that it is
  // wrong here, so it stays away after the next analysis.
  async function hide(o) {
    const entry = { type: o.type, page: o.page, x: o.x, y: o.y, w: o.w, h: o.h, objId: o.id };
    entry.saved = dismissObject(doc.id, o);
    setDismissed((ds) => [...ds, entry]);
    setSaving((n) => n + 1);
    try {
      await entry.saved;
    } catch (e) {
      setDismissed((ds) => ds.filter((d) => d !== entry));
      A.toast('Nicht gelöscht: ' + e.message);
    } finally {
      setSaving((n) => n - 1);
    }
  }
  async function unhide(o) {
    const entry = dismissedRef.current.find((d) => d.objId === o.id);
    if (!entry) return;
    setDismissed((ds) => ds.filter((d) => d !== entry));
    try {
      await restoreObject(doc.id, await entry.saved);
    } catch (e) {
      setDismissed((ds) => [...ds, entry]);
      A.toast('Nicht wiederhergestellt: ' + e.message);
    }
  }
  // One change of a manual object, undoable; `after` and `before` are full object states.
  const change = (label, before, after) =>
    commit(
      label,
      () => persist({ ...after, regionId: current(after.id)?.regionId }),
      () => persist({ ...before, regionId: current(before.id)?.regionId })
    );
  // A recognized object becomes manual on its first edit.
  const adopt = (o) =>
    o.manual ? o : { ...o, id: 'm-' + uid(), manual: true, regionId: undefined };
  const [tab, setTab] = usePersisted('ed.tab', 'home');
  // Reading and confirming values needs no tools; the ribbon and structure view come with "Bearbeiten".
  const [expert, setExpert] = usePersisted('ed.expert', false);
  const [ribbonOpen, setRibbonOpen] = usePersisted('ed.ribbon', true);
  const [leftOpen, setLeftOpen] = usePersisted('ed.left', true);
  const [rightOpen, setRightOpen] = usePersisted('ed.right', true);
  const [lw, setLw] = usePersisted('ed.lw', 230);
  const [rw, setRw] = usePersisted('ed.rw', 320);
  // Fits the page width until someone chooses a zoom; a narrow window is no reason to remember one.
  const [chosen, setChosen] = usePersisted('ed.zoom.chosen', null);
  const [fitted, setFitted] = useState(100);
  const zoom = chosen ?? fitted;
  const setZoom = (z) => setChosen(typeof z === 'function' ? z(zoom) : z);
  const [rep, setRep] = useState('original');
  const [tool, setTool] = useState('select');
  const [drawType, setDrawType] = useState('table');
  const [showAnn, setShowAnn] = usePersisted('ed.ann', true);
  const [sel, setSel] = useState(() => (focusKey ? 'f-' + focusKey : null));
  const [cell, setCell] = useState(null);
  const [draft, setDraft] = useState(null);
  const [drag, setDrag] = useState(null); // { id, box } while a marking is moved or resized
  const [mlSource, setMlSource] = useState(null); // source box of a suggestion being reviewed
  const [leftTab, setLeftTab] = useState('outline');
  const sheetRef = useRef(null);
  const viewerRef = useRef(null);
  useEffect(() => {
    if (focusKey) {
      setSel('f-' + focusKey);
      setTab('fields');
    }
  }, [focusKey]);
  useEffect(() => {
    const v = viewerRef.current;
    const o = new ResizeObserver(() =>
      setFitted(Math.max(40, Math.min(130, Math.floor(((v.clientWidth - 48) / PW) * 100))))
    );
    o.observe(v);
    return () => o.disconnect();
  }, []);
  // A value without a place in the document can still be selected and edited.
  const virtualKey = sel?.startsWith('f-') ? sel.slice(2) : null;
  const selObj =
    objs.find((o) => o.id === sel) ??
    (virtualKey && doc.fields.some((x) => x.key === virtualKey)
      ? {
          id: sel,
          type: 'field',
          key: virtualKey,
          page: pg,
          label: labelOf(virtualKey),
          virtual: true,
        }
      : undefined);
  const selectField = (key) => {
    const o = [...manual, ...source.objs].find((x) => x.type === 'field' && x.key === key);
    if (o && o.page !== pg) setPg(o.page);
    setSel(o ? o.id : 'f-' + key);
    setCell(null);
  };
  const field = selObj?.type === 'field' ? doc.fields.find((x) => x.key === selObj.key) : null;
  const scale = zoom / 100;
  const busy = ['processing', 'queued', 'uploaded'].includes(doc.state);

  // A recognized field is marked as "Nicht vorhanden" instead; its value belongs to the schema.
  const canRemove = (o) => !!o && !o.virtual && (o.manual || o.type !== 'field');
  const goTo = (n) => {
    setPg(n);
    setSel(null);
    setCell(null);
  };

  const commit = (label, apply, revert) => {
    apply();
    setHist((h) => ({ past: [...h.past, { label, apply, revert }], future: [] }));
  };
  const undo = () =>
    setHist((h) => {
      const last = h.past.at(-1);
      if (!last) return h;
      last.revert();
      A.toast('Rückgängig: ' + last.label);
      return { past: h.past.slice(0, -1), future: [last, ...h.future] };
    });
  const redo = () =>
    setHist((h) => {
      const nx = h.future[0];
      if (!nx) return h;
      nx.apply();
      return { past: [...h.past, nx], future: h.future.slice(1) };
    });

  useKeydown((e) => {
    if (e.target.closest('input,textarea,[role=combobox],[role=dialog],[role=menu]')) return;
    const mod = e.metaKey || e.ctrlKey;
    const k = e.key.toLowerCase();
    if (mod && k === 'z') {
      e.preventDefault();
      e.shiftKey ? redo() : undo();
      return;
    }
    if (mod && k === 'y') {
      e.preventDefault();
      redo();
      return;
    }
    if (mod) return;
    if (k === 'v' || k === 'escape') {
      setTool('select');
      setDraft(null);
    } else if (k === 'b' && expert) setTool('draw');
    else if (k === 'h') setTool('pan');
    else if (k === '[' && expert) setLeftOpen((x) => !x);
    else if (k === ']') setRightOpen((x) => !x);
    else if (k === '+' || k === '=') setZoom((z) => Math.min(300, z + 10));
    else if (k === '-') setZoom((z) => Math.max(40, z - 10));
    else if (field && needsLook(field) && !field.bad && field.value !== null && k === 'enter') {
      if (e.target.closest('button,a')) return;
      A.decide(doc.id, field.key, 'confirm');
      e.preventDefault();
    } else if ((k === 'delete' || k === 'backspace') && expert && canRemove(selObj)) {
      e.preventDefault();
      removeObj(selObj);
    }
  });

  function removeObj(o) {
    if (o.pending) {
      setManual((ms) => ms.filter((m) => m.id !== o.id));
      setSel(null);
      return;
    }
    // Without its manual version the recognized object below would come back at once.
    const recognized = !o.manual
      ? [o]
      : o.type === 'field'
        ? []
        : source.objs.filter((a) => a.type === o.type && overlap(a, o) > 0.6);
    A.ask(
      `${TYPE_NAME[o.type]} löschen?`,
      'Gelöscht wird nur die Markierung. Das Original bleibt unverändert, und die nächste Analyse legt sie nicht wieder an. Sie können den Schritt rückgängig machen.',
      () => {
        commit(
          TYPE_NAME[o.type] + ' löschen',
          () => {
            if (o.manual) unpersist(current(o.id));
            recognized.forEach(hide);
          },
          () => {
            recognized.forEach(unhide);
            if (o.manual) persist({ ...o, regionId: undefined });
          }
        );
        setSel(null);
        setCell(null);
      }
    );
  }
  const pt = (e) => {
    const r = sheetRef.current.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  };
  function onDown(e) {
    if (e.button !== 0) return;
    if (tool === 'pan') {
      const v = viewerRef.current;
      const sx = e.clientX,
        sy = e.clientY,
        l = v.scrollLeft,
        t = v.scrollTop;
      const mv = (ev) => {
        v.scrollLeft = l - (ev.clientX - sx);
        v.scrollTop = t - (ev.clientY - sy);
      };
      const up = () => {
        window.removeEventListener('mousemove', mv);
        window.removeEventListener('mouseup', up);
      };
      window.addEventListener('mousemove', mv);
      window.addEventListener('mouseup', up);
      return;
    }
    if (tool !== 'draw') {
      if (e.target === sheetRef.current || e.target.classList.contains('pg-txt')) {
        setSel(null);
        setCell(null);
      }
      return;
    }
    const p0 = pt(e);
    setDraft({ x: p0.x, y: p0.y, w: 0, h: 0 });
    const mv = (ev) => {
      const p = pt(ev);
      setDraft({
        x: Math.min(p0.x, p.x),
        y: Math.min(p0.y, p.y),
        w: Math.abs(p.x - p0.x),
        h: Math.abs(p.y - p0.y),
      });
    };
    const up = (ev) => {
      window.removeEventListener('mousemove', mv);
      window.removeEventListener('mouseup', up);
      const p = pt(ev);
      const r = {
        x: Math.min(p0.x, p.x),
        y: Math.min(p0.y, p.y),
        w: Math.abs(p.x - p0.x),
        h: Math.abs(p.y - p0.y),
      };
      setDraft(null);
      if (r.w < 0.02 || r.h < 0.012) return;
      const snap = (v) => Math.round(v * 200) / 200; // snaps to a 0.5 % grid (text-hull snapping in the product)
      const o = {
        id: 'm-' + uid(),
        type: drawType,
        page: pg,
        x: snap(r.x),
        y: snap(r.y),
        w: snap(r.w),
        h: snap(r.h),
        label: TYPE_NAME[drawType] + ' (manuell)',
        manual: true,
        ...(drawType === 'table'
          ? {
              cols: [0.5],
              rows: [0.5],
              roles: { 0: 'header' },
              cells: [],
              head: [],
              semantic: 'Nicht zugeordnet',
              borders: 'keine',
            }
          : {}),
        ...(drawType === 'heading' ? { level: 2 } : {}),
        ...(drawType === 'image'
          ? { meta: { kind: 'Bild', px: '—', cls: 'nicht klassifiziert', conf: null } }
          : {}),
      };
      if (o.type === 'field')
        setManual((ms) => [...ms, { ...o, pending: true }]); // persisted once a field is chosen
      else
        commit(
          'Bereich anlegen',
          () => persist({ ...o, regionId: undefined }),
          () => unpersist(current(o.id))
        );
      setSel(o.id);
      setTool('select');
    };
    window.addEventListener('mousemove', mv);
    window.addEventListener('mouseup', up);
  }
  // Moves a marking, or resizes it at a corner. A mouse can grab any marking at once; a finger first
  // selects it, so the page still scrolls.
  function startDrag(e, o, grab) {
    if (e.button !== 0 || tool !== 'select') return;
    if (e.pointerType !== 'mouse' && sel !== o.id) return;
    e.stopPropagation();
    const from = pt(e);
    let box = null;
    const mv = (ev) => {
      if (!box && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 4) return;
      const p = pt(ev);
      box = dragBox(o, grab, p.x - from.x, p.y - from.y);
      setDrag({ id: o.id, box });
    };
    const end = (ev) => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      setDrag(null);
      if (box && ev.type === 'pointerup')
        place(o, box, grab === 'move' ? 'Verschieben' : 'Größe ändern');
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }
  // Box changes show at once and are written one after another, so a second one finds the region
  // the first one created. A failed one goes back.
  function putBox(o) {
    const prev = current(o.id);
    setManual((ms) =>
      prev ? ms.map((m) => (m.id === o.id ? { ...m, ...boxOf(o) } : m)) : [...ms, o]
    );
    writes.current = writes.current
      .then(() =>
        persist({ ...o, regionId: current(o.id)?.regionId }, () => boxOf(current(o.id) ?? o))
      )
      .catch(() =>
        setManual((ms) =>
          prev
            ? ms.map((m) => (m.id === o.id ? { ...m, ...boxOf(prev) } : m))
            : ms.filter((m) => m.id !== o.id)
        )
      );
  }
  function place(o, box, label) {
    if (o.pending) {
      setManual((ms) => ms.map((m) => (m.id === o.id ? { ...m, ...box } : m)));
      return;
    }
    const fl = o.type === 'field' ? doc.fields.find((f) => f.key === o.key) : null;
    const before = fl
      ? { ...adopt(o), apiKey: o.apiKey ?? fl.apiKey, value: fl.raw ?? '' }
      : adopt(o);
    const after = { ...before, ...box, value: undefined };
    // The recognized object a marking leaves behind would show up again at its old place.
    const left =
      o.type === 'field'
        ? []
        : source.objs.filter(
            (a) => a.type === o.type && overlap(a, o) > 0.6 && overlap(a, after) <= 0.6
          );
    if (!o.manual) setSel(before.id);
    commit(
      label,
      () => {
        left.forEach(hide);
        // First the recognized place with its value: the server then sees whether the words changed.
        if (fl && !o.manual) putBox(before);
        putBox(after);
      },
      () => {
        left.forEach(unhide);
        // Removing a field's marking would remove its value, so that one returns to its old place.
        if (fl || o.manual) putBox(before);
        else
          writes.current = writes.current.then(() => unpersist(current(before.id))).catch(() => {});
      }
    );
  }
  // A cell joins its right neighbour, if there is one and neither is part of a joined cell yet.
  const canMerge =
    cell &&
    selObj?.type === 'table' &&
    cell.c < selObj.cols.length &&
    !(selObj.merges ?? []).some((m) => m.r === cell.r && Math.abs(m.c - cell.c) < 2);
  function tableOp(op) {
    const t = selObj;
    if (!t || t.type !== 'table') return;
    const cur = { cols: t.cols, rows: t.rows, merges: t.merges || [], roles: t.roles || {} };
    let next = { ...cur };
    if (op === 'addcol') {
      const at = cell ? ([0, ...cur.cols, 1][cell.c] + [0, ...cur.cols, 1][cell.c + 1]) / 2 : 0.5;
      next.cols = [...cur.cols, at].sort((a, b) => a - b);
    }
    if (op === 'addrow') {
      const at = cell ? ([0, ...cur.rows, 1][cell.r] + [0, ...cur.rows, 1][cell.r + 1]) / 2 : 0.5;
      next.rows = [...cur.rows, at].sort((a, b) => a - b);
    }
    if (op === 'delcol' && cell && cur.cols.length)
      next.cols = cur.cols.filter((_, i) => i !== Math.min(cell.c, cur.cols.length - 1));
    if (op === 'delrow' && cell && cur.rows.length)
      next.rows = cur.rows.filter((_, i) => i !== Math.min(cell.r, cur.rows.length - 1));
    if (op === 'merge' && canMerge) next.merges = [...cur.merges, { r: cell.r, c: cell.c, cs: 2 }];
    if (op === 'split' && cell)
      next.merges = cur.merges.filter((m) => !(m.r === cell.r && m.c === cell.c));
    if (op.startsWith('role:') && cell) next.roles = { ...cur.roles, [cell.r]: op.slice(5) };
    const label =
      {
        addcol: 'Spaltengrenze',
        addrow: 'Zeilengrenze',
        delcol: 'Spaltengrenze löschen',
        delrow: 'Zeilengrenze löschen',
        merge: 'Zellen verbinden',
        split: 'Zelle teilen',
      }[op] || 'Zellrolle';
    const m = adopt(t);
    if (!t.manual) {
      setSel(m.id);
      commit(
        label,
        () => persist({ ...m, ...next, regionId: undefined }),
        () => unpersist(current(m.id))
      );
    } else change(label, { ...t, ...cur }, { ...t, ...next });
  }
  async function recognizeInRegion() {
    const t = selObj;
    if (!t || t.type !== 'table') return;
    if (!t.manual) {
      A.toast('Diese Tabelle stammt bereits aus der Erkennung.');
      return;
    }
    try {
      const r = await api(`/documents/${doc.id}/table-corrections`, {
        method: 'POST',
        body: {
          id: crypto.randomUUID(),
          op: 'create',
          beforeRegionId: t.regionId ?? null,
          page: t.page,
          x0: t.x,
          y0: t.y,
          x1: t.x + t.w,
          y1: t.y + t.h,
        },
      });
      if (r?.region) {
        const next = { ...regionToObject(r.region, labelOf), id: t.id };
        setManual((ms) => ms.map((m) => (m.id === t.id ? next : m)));
        // Undoable like any other change: undo restores the boundaries drawn before.
        setHist((h) => ({
          past: [
            ...h.past,
            {
              label: 'Im Bereich erkennen',
              apply: () => persist({ ...next, regionId: current(t.id)?.regionId }),
              revert: () => persist({ ...t, regionId: current(t.id)?.regionId }),
            },
          ],
          future: [],
        }));
        A.toast(
          'Zeilen und Spalten aus dem Text im Bereich vorgeschlagen. Sie bleiben bearbeitbar.'
        );
      }
    } catch (e) {
      A.toast('Erkennung im Bereich fehlgeschlagen: ' + e.message);
    }
  }

  function exportJson() {
    const data = {
      document: {
        id: doc.id,
        title: doc.title,
        file: doc.file,
        date: doc.date,
        labels: doc.labels,
        schema: SCHEMAS.find((x) => x.id === doc.schema)?.name ?? null,
      },
      fields: doc.fields.map((f) => ({
        key: f.key,
        label: f.label,
        value: f.raw ?? f.value,
        confirmed: f.st === 'confirmed' || f.st === 'corrected',
        confidence: f.conf,
      })),
      structure: allObjs.map((o) => ({
        type: o.type,
        page: o.page,
        box: [o.x, o.y, o.x + o.w, o.y + o.h],
        manual: !!o.manual,
        label: o.label,
        ...(o.type === 'table' ? { rows: o.grid ?? [o.head ?? [], ...(o.cells ?? [])] } : {}),
      })),
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    );
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: (doc.title || 'dokument') + '.json',
    });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  /* ---- ribbon content ---- */
  const RB = ({ ic, l, on, dis, why, run, k }) =>
    html`<button class="rb" aria-pressed=${on} disabled=${dis} title=${dis ? why : k ? `${l} (${k})` : l} onClick=${run}><${Icon} n=${ic} s=${18} />${l}</button>`;
  const RS = ({ ic, l, dis, why, run, on }) =>
    html`<button class="rb small" aria-pressed=${on} disabled=${dis} title=${dis ? why : l} onClick=${run}><${Icon} n=${ic} s=${14} />${l}</button>`;
  const docSchema = SCHEMAS.find((x) => x.id === doc.schema);
  const G = ({ cap, children }) =>
    html`<div class="grp"><div class="items">${children}</div><div class="cap">${cap}</div></div>`;
  const tools = html`<${G} cap="Werkzeug"><${RB} ic="mouse-pointer-2" l="Auswahl" k="V" on=${tool === 'select'} run=${() => setTool('select')} /><${RB} ic="hand" l="Verschieben" k="H" on=${tool === 'pan'} run=${() => setTool('pan')} /><${RB} ic="square-dashed" l="Bereich" k="B" on=${tool === 'draw'} run=${() => setTool('draw')} /></${G}>`;
  const history = html`<${G} cap="Verlauf"><div class="rcol"><${RS} ic="undo-2" l="Rückgängig" dis=${!hist.past.length} why="Nichts rückgängig zu machen" run=${undo} /><${RS} ic="redo-2" l="Wiederholen" dis=${!hist.future.length} why="Nichts zu wiederholen" run=${redo} /></div></${G}>`;
  const drawAs = html`<${G} cap="Neuer Bereich als"><${Seg} label="Neuer Bereich als" value=${drawType} set=${(t) => {
    setDrawType(t);
    setTool('draw');
  }} items=${['heading', 'text', 'field', 'table', 'image'].map((t) => [
    t,
    html`<span class="state-dot" style=${{ background: TYPE_COLOR[t] }}></span>${TYPE_NAME[t]}`,
  ])} /></${G}>`;
  const isTable = selObj?.type === 'table';
  const fieldOpen = field && !['confirmed', 'corrected'].includes(field.st);
  const bands = {
    home: html`${history}${tools}<${G} cap="Einordnen"><div class="rcol" style=${{ gap: 'var(--dv-space-2xs)' }}>
        <${SchemaField} doc=${doc} cls="rsel" prefix="Schema: " />
        <${LabelField} doc=${doc} cls="rsel" /></div>
        <div class="rchips">${doc.labels.length ? html`<${LabelChips} doc=${doc} />` : html`<span class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>Keine Labels</span>`}</div></${G}>
      <${G} cap="Anzeigen"><${RB} ic=${showAnn ? 'eye' : 'eye-off'} l="Markierungen" on=${showAnn} run=${() => setShowAnn(!showAnn)} /></${G}>
      <${G} cap="Dokument"><${RB} ic="refresh-cw" l="Neu analysieren" dis=${busy} why="Eine Analyse läuft bereits. Sie wird nicht doppelt gestartet." run=${() => A.retry(doc.id)} /><${RB} ic="send" l="Veröffentlichen" dis=${doc.state !== 'ready' || !docSchema} why=${!docSchema ? 'Ordnen Sie zuerst ein Schema zu.' : doc.state === 'published' ? 'Bereits veröffentlicht; neue Korrekturen erzeugen eine neue Fassung.' : 'Erst alle Pflichtfelder bestätigen.'} run=${() => A.publish(doc.id)} /><${RB} ic="download" l="Exportieren" run=${exportJson} /></${G}>`,
    page: html`${history}<${G} cap="Erkennung"><${RB} ic="scan-text" l="Neu lesen" dis=${busy} why="Analyse läuft bereits." run=${() => A.retry(doc.id)} /></${G}>`,
    text: html`${history}<${G} cap="Text"><${RB} ic="text-cursor" l="Textblock" on=${tool === 'draw' && drawType === 'text'} run=${() => {
      setDrawType('text');
      setTool('draw');
    }} /><${RB} ic="list-ordered" l="Lesereihenfolge" run=${() => {
      setLeftOpen(true);
      setLeftTab('outline');
    }} /></${G}><${G} cap="Darstellung"><${RB} ic="file-type" l="Erkannter Text" on=${rep === 'text'} run=${() => setRep(rep === 'text' ? 'original' : 'text')} /></${G}>`,
    fields: html`${history}<${G} cap="Wert"><${RB} ic="check" l="Bestätigen" k="Enter" dis=${!fieldOpen} why=${field ? 'Wert ist bereits bestätigt.' : 'Wählen Sie ein Feld im Dokument oder links.'} run=${() => A.decide(doc.id, field.key, 'confirm')} /><${RB} ic="pencil" l="Korrigieren" dis=${!field} why="Wählen Sie zuerst ein Feld." run=${() => {
      setRightOpen(true);
      document.getElementById('insp-value')?.focus();
    }} /><${RB} ic="circle-off" l="Nicht vorhanden" dis=${!field} why="Wählen Sie zuerst ein Feld." run=${() => A.decide(doc.id, field.key, 'absent')} /></${G}>
      <${G} cap="Position"><${RB} ic="crosshair" l="Neu markieren" dis=${!field} why="Wählen Sie zuerst ein Feld." run=${() => {
        setDrawType('field');
        setTool('draw');
      }} /></${G}>
      <${G} cap="Dokument"><${RB} ic="list-checks" l="Nächster offener" run=${() => {
        const nx = doc.fields.find((x) => needsLook(x) && x.key !== field?.key);
        if (nx) setSel('f-' + nx.key);
        else A.toast('Keine offenen Werte mehr in diesem Dokument.');
      }} /></${G}>`,
    tables: html`${history}<${G} cap="Anlegen"><${RB} ic="table-2" l="Tabelle zeichnen" on=${tool === 'draw' && drawType === 'table'} run=${() => {
      setDrawType('table');
      setTool('draw');
    }} /><${RB} ic="wand-sparkles" l="Im Bereich erkennen" dis=${!isTable} why="Zeichnen oder wählen Sie zuerst eine Tabelle." run=${recognizeInRegion} /></${G}>
      <${G} cap="Grenzen"><div class="rcol"><${RS} ic="between-vertical-start" l="Spalte teilen" dis=${!isTable} why="Wählen Sie eine Tabelle." run=${() => tableOp('addcol')} /><${RS} ic="between-horizontal-start" l="Zeile teilen" dis=${!isTable} why="Wählen Sie eine Tabelle." run=${() => tableOp('addrow')} /></div><div class="rcol"><${RS} ic="eraser" l="Spaltengrenze weg" dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('delcol')} /><${RS} ic="eraser" l="Zeilengrenze weg" dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('delrow')} /></div></${G}>
      <${G} cap="Zellen"><div class="rcol"><${RS} ic="merge" l="Verbinden" dis=${!canMerge} why=${cell ? 'Rechts davon gibt es keine freie Zelle.' : 'Wählen Sie eine Zelle.'} run=${() => tableOp('merge')} /><${RS} ic="split" l="Teilen" dis=${!cell} why="Wählen Sie eine verbundene Zelle." run=${() => tableOp('split')} /></div><div class="rcol"><${RS} ic="heading" l="Kopfzeile" dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('role:header')} /><${RS} ic="sigma" l="Summenzeile" dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('role:total')} /></div></${G}>`,
    images: html`${history}<${G} cap="Bild"><${RB} ic="image-plus" l="Bild markieren" on=${tool === 'draw' && drawType === 'image'} run=${() => {
      setDrawType('image');
      setTool('draw');
    }} /></${G}>`,
    structure: html`${history}${tools}${drawAs}<${G} cap="Gliederung"><${RB} ic="list-tree" l="Gliederung" on=${leftOpen && leftTab === 'outline'} run=${() => {
      setLeftOpen(true);
      setLeftTab('outline');
    }} /></${G}>`,
  };
  const openFields = doc.fields.filter(needsLook);
  const openN = openFields.length;
  const firstOpen = doc.dupOf ? null : openFields[0];
  const TABS = [
    ['home', 'Start'],
    ['page', 'Seite'],
    ['text', 'Text'],
    ['fields', 'Felder', openN],
    ['tables', 'Tabellen'],
    ['images', 'Bilder'],
    ['structure', 'Struktur'],
  ];

  function dragPane(side, e) {
    const sx = e.clientX,
      w0 = side === 'l' ? lw : rw;
    const el = e.currentTarget;
    el.classList.add('drag');
    const mv = (ev) => {
      const d = ev.clientX - sx;
      const w = Math.max(180, Math.min(460, side === 'l' ? w0 + d : w0 - d));
      side === 'l' ? setLw(w) : setRw(w);
    };
    const up = () => {
      el.classList.remove('drag');
      window.removeEventListener('mousemove', mv);
      window.removeEventListener('mouseup', up);
    };
    window.addEventListener('mousemove', mv);
    window.addEventListener('mouseup', up);
  }
  function fit(kind) {
    const v = viewerRef.current;
    if (!v) return;
    const zw = ((v.clientWidth - 48) / PW) * 100;
    const zh = ((v.clientHeight - 48) / PH) * 100;
    setChosen(kind === 'width' ? null : Math.round(Math.max(20, Math.min(zw, zh))));
  }
  const procIdx =
    doc.state === 'queued' || doc.state === 'uploaded'
      ? -1
      : doc.state === 'processing'
        ? (doc.stage ?? 2)
        : doc.state === 'failed'
          ? 1
          : doc.state === 'partial'
            ? 3
            : 6;

  return html`<${Fragment}>
  <div class="ed">
    <div class="edhead">
      <${IconBtn} n="menu" label="Menü öffnen" class="only-s" onClick=${() => A.setNavOpen(true)} />
      <a class="icon" href=${BASE + documentsPath(S.settings)} aria-label="Zurück zu den Dokumenten"><${Icon} n="arrow-left" /></a>
      <h2>${doc.title}</h2><${StateBadge} state=${doc.state} />
      ${doc.state === 'published' && hist.past.length ? html`<${Badge} tone="warn" title="Neuere Korrekturen sind noch nicht veröffentlicht">Unveröffentlichte Änderungen</${Badge}>` : null}
      <span class="muted" style=${{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>${doc.from} · <button class="linkish" title="Schema und Labels rechts unter „Dokument“" onClick=${() => {
        setSel(null);
        setRightOpen(true);
      }}>${docSchema ? docSchema.name + ' v' + docSchema.version : 'kein Schema'}</button></span>
      <span style=${{ marginLeft: 'auto', display: 'flex', gap: 'var(--dv-space-xs)', alignItems: 'center' }}>
        ${firstOpen ? html`<a class="btn sm" href=${`${BASE}tasks/${doc.id}/${firstOpen.key}`}><${Icon} n="list-checks" s=${14} />Werte prüfen</a>` : null}
        ${doc.state === 'ready' && docSchema ? html`<${Btn} kind="sm primary" icon="send" onClick=${() => A.publish(doc.id)}>Veröffentlichen</${Btn}>` : null}
        <${Btn} kind="sm" icon=${expert ? 'check' : 'pencil-ruler'} aria-pressed=${expert} title="Werkzeuge für Felder, Tabellen und Struktur" onClick=${() => {
          setExpert(!expert);
          setTool('select');
          if (expert && selObj && selObj.type !== 'field') setSel(null);
        }}>${expert ? 'Fertig' : 'Bearbeiten'}</${Btn}>
        ${expert ? null : html`<${IconBtn} n="panel-right" label="Werte ein/aus" aria-pressed=${rightOpen} onClick=${() => setRightOpen(!rightOpen)} title="Werte ( ] )" />`}
        <${IconBtn} n="trash-2" label="Dokument löschen" onClick=${() => {
          A.askDeleteDocs([doc.id], () => nav(documentsPath(S.settings)));
        }} />
      </span>
    </div>
    ${
      expert
        ? html`<div class=${'ribbon' + (ribbonOpen ? '' : ' collapsed')}>
      <div class="rtabs" role="tablist" aria-label="Werkzeugleiste">
        ${TABS.map(
          ([id, l, n]) =>
            html`<button key=${id} role="tab" aria-selected=${tab === id} class=${'rtab' + (tab === id ? ' on' : '')} onClick=${() => {
              setTab(id);
              if (!ribbonOpen) setRibbonOpen(true);
            }}>${l}${n ? html`<span class="n num">${n}</span>` : null}</button>`
        )}
        <span class="r">
          <${IconBtn} n="panel-left" label="Strukturbereich ein/aus" aria-pressed=${leftOpen} onClick=${() => setLeftOpen(!leftOpen)} title="Struktur ( [ )" />
          <${IconBtn} n="panel-right" label="Inspektor ein/aus" aria-pressed=${rightOpen} onClick=${() => setRightOpen(!rightOpen)} title="Inspektor ( ] )" />
          <${IconBtn} n=${ribbonOpen ? 'chevron-up' : 'chevron-down'} label=${ribbonOpen ? 'Ribbon einklappen' : 'Ribbon ausklappen'} onClick=${() => setRibbonOpen(!ribbonOpen)} title="Ribbon ein/aus" />
        </span>
      </div>
      <div class="band" role="tabpanel">${bands[tab]}</div>
    </div>`
        : null
    }
    ${
      doc.state !== 'ready' && doc.state !== 'published' && doc.state !== 'review'
        ? html`<div class="proc" role="status">
      <span class="stages" style=${{ width: 220, flex: 'none' }}>${STAGES.map((s, i) => html`<span key=${s} title=${s} class=${doc.state === 'failed' && i === procIdx ? 'fail' : i < procIdx ? 'done' : i === procIdx && doc.state === 'processing' ? 'run' : ''}></span>`)}</span>
      <span>${doc.state === 'failed' ? doc.note : doc.state === 'partial' ? doc.note || 'Text und Layout fertig; Felder nur teilweise.' : doc.state === 'processing' ? `Analyse läuft: ${STAGES[procIdx]}. Sie können weiterarbeiten; manuelle Bereiche bleiben erhalten.` : 'Wartet auf einen freien Analyse-Platz.'}</span>
      ${doc.state === 'failed' ? html`<${Btn} kind="sm" style=${{ marginLeft: 'auto' }} onClick=${() => A.retry(doc.id)}>Erneut versuchen</${Btn}>` : null}
      ${
        doc.state === 'partial'
          ? html`<${Btn} kind="sm" style=${{ marginLeft: 'auto' }} onClick=${() => {
              setExpert(true);
              setTab('structure');
              setTool('draw');
            }}>Manuell strukturieren</${Btn}>`
          : null
      }</div>`
        : null
    }
    <div class="edbody">
      ${
        expert && leftOpen
          ? html`<aside class="pane l" style=${{ width: lw }} aria-label="Struktur">
        <div class="ptabs">${[
          ['pages', 'Seiten'],
          ['outline', 'Gliederung'],
          ['fields', 'Felder'],
        ].map(
          ([id, l]) =>
            html`<button key=${id} class=${'chip' + (leftTab === id ? ' on' : '')} onClick=${() => setLeftTab(id)}>${l}</button>`
        )}</div>
        ${
          leftTab === 'pages'
            ? source.status === 'ready'
              ? html`<${Thumbs} count=${source.count} page=${pg} load=${source.thumb} onOpen=${goTo} />`
              : null
            : leftTab === 'fields'
              ? html`<div class="outline" style=${{ padding: 'var(--dv-space-xs)' }}>${
                  doc.fields.length
                    ? doc.fields.map(
                        (fl) =>
                          html`<button key=${fl.key} class=${sel === 'f-' + fl.key ? 'on' : ''} onClick=${() => {
                            selectField(fl.key);
                            setTab('fields');
                          }}><${ValState} st=${fl.st} conf=${fl.conf} /><span style=${{ flex: 1 }}>${fl.label}</span><span class="muted num" style=${{ fontSize: 'var(--dv-font-size-xs)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 90 }}>${fmtVal(fl)}</span></button>`
                      )
                    : html`<div class="empty" style=${{ padding: 'var(--dv-space-lg)' }}><p>Keine Felder. Ordnen Sie ein Schema zu oder markieren Sie ein Feld.</p><${Btn} kind="sm" onClick=${() => {
                        setDrawType('field');
                        setTool('draw');
                      }}>Feld markieren</${Btn}></div>`
                }</div>`
              : html`<${Outline} objs=${allObjs} count=${source.count} page=${pg} sel=${sel} onPage=${goTo} onPick=${(
                  o
                ) => {
                  if (o.page !== pg) setPg(o.page);
                  setSel(o.id);
                  setCell(null);
                }} />`
        }
      </aside><div class="resizer" role="separator" aria-orientation="vertical" aria-label="Struktur-Breite" onMouseDown=${(e) => dragPane('l', e)}></div>`
          : null
      }
      <div class="viewer" ref=${viewerRef} style=${{ cursor: tool === 'draw' ? 'crosshair' : tool === 'pan' ? 'grab' : 'default' }}>
        ${
          rep === 'text'
            ? html`<div
                class="sheet"
                style=${{ width: PW * scale, padding: 40 * scale, fontSize: 13 * scale, fontFamily: 'var(--dv-font-family-sans)', minHeight: PH * scale }}
              >
                ${items.map((it, i) => html`<p key=${i} style=${{ margin: '0 0 var(--dv-space-xs)', fontWeight: it.bold ? 700 : 400 }}>${it.txt}</p>`)}
              </div>`
            : html`<div
                class="sheet"
                ref=${sheetRef}
                style=${{ width: PW * scale, height: PH * scale, '--gap': Math.min(3, 3 * scale) + 'px' }}
                onMouseDown=${onDown}
              >
                ${source.img ? html`<img class="pg-img" src=${source.img.src} alt=${'Seite ' + pg} draggable="false" />` : html`<${PageWait} doc=${doc} status=${source.status} />`}
                ${
                  (showAnn || !expert) &&
                  (expert ? objs : objs.filter((x) => x.type === 'field')).map((o) => {
                    const fl = o.type === 'field' ? doc.fields.find((x) => x.key === o.key) : null;
                    const st = fl ? fl.st : o.proposal ? 'suggested' : 'ok';
                    const color = TYPE_COLOR[o.type];
                    const b = drag?.id === o.id ? drag.box : o;
                    return html`<div key=${o.id} class=${'ann' + (sel === o.id ? ' sel' : '') + (st === 'suggested' || (fl && needsLook(fl)) ? ' st-suggested' : '')} style=${{ left: b.x * 100 + '%', top: b.y * 100 + '%', width: b.w * 100 + '%', height: b.h * 100 + '%', borderColor: color, color, pointerEvents: tool === 'draw' ? 'none' : 'auto', background: fl && fl.st === 'missing' ? 'repeating-linear-gradient(45deg,transparent 0 4px,var(--dv-color-danger-soft) 4px 8px)' : undefined }}
              onPointerDown=${(e) => startDrag(e, o, 'move')} onMouseDown=${(e) => {
                if (tool === 'select') {
                  e.stopPropagation();
                  setSel(o.id);
                  if (o.type !== 'table') setCell(null);
                  if (o.type === 'field')
                    setTab((t) => (t === 'home' || t === 'structure' ? 'fields' : t));
                }
              }} title=${TYPE_NAME[o.type] + ': ' + o.label}>
              ${sel === o.id ? html`<span class="tag" style=${{ background: color }}>${TYPE_NAME[o.type]} · ${o.label}${fl ? ' · ' + ({ confirmed: 'bestätigt', corrected: 'korrigiert', missing: 'fehlt', rejected: 'verworfen' }[fl.st] || pct(fl.conf)) : ''}</span>` : null}
              ${
                o.type === 'table' &&
                html`${o.cols.map((c, i) => html`<div key=${'c' + i} class="vline" style=${{ left: c * 100 + '%' }}></div>`)}${o.rows.map((r, i) => html`<div key=${'r' + i} class="hline" style=${{ top: r * 100 + '%', borderTopStyle: (o.roles || {})[i] === 'header' ? 'solid' : 'dashed' }}></div>`)}
                ${
                  sel === o.id
                    ? (() => {
                        const cs = [0, ...o.cols, 1],
                          rs = [0, ...o.rows, 1];
                        return rs.slice(0, -1).flatMap((r0, ri) =>
                          cs.slice(0, -1).map((c0, ci) => {
                            const m = (o.merges || []).find((x) => x.r === ri && x.c === ci);
                            const c1 = m ? cs[Math.min(ci + m.cs, cs.length - 1)] : cs[ci + 1];
                            const on = cell && cell.r === ri && cell.c === ci;
                            return html`<div key=${ri + '-' + ci} onMouseDown=${(e) => {
                              e.stopPropagation();
                              setSel(o.id);
                              setCell({ r: ri, c: ci });
                              setTab('tables');
                            }} class=${on ? 'cellsel' : ''} style=${{ position: 'absolute', left: c0 * 100 + '%', top: r0 * 100 + '%', width: (c1 - c0) * 100 + '%', height: (rs[ri + 1] - r0) * 100 + '%', cursor: 'cell' }}></div>`;
                          })
                        );
                      })()
                    : null
                }`
              }
              ${sel === o.id && tool === 'select' ? CORNERS.map((c) => html`<span key=${c} class=${'h ' + c} data-corner=${c} onPointerDown=${(e) => startDrag(e, o, c)}></span>`) : null}
            </div>`;
                  })
                }
          ${mlSource && mlSource.page === pg ? html`<div class="draw" data-ml-source style=${{ left: mlSource.bbox[0] * 100 + '%', top: mlSource.bbox[1] * 100 + '%', width: (mlSource.bbox[2] - mlSource.bbox[0]) * 100 + '%', height: (mlSource.bbox[3] - mlSource.bbox[1]) * 100 + '%', pointerEvents: 'none' }}></div>` : null}
          ${draft ? html`<div class="draw" style=${{ left: draft.x * 100 + '%', top: draft.y * 100 + '%', width: draft.w * 100 + '%', height: draft.h * 100 + '%' }}></div>` : null}
        </div>`
        }
      </div>
      ${
        rightOpen
          ? html`<div class="resizer" role="separator" aria-orientation="vertical" aria-label="Inspektor-Breite" onMouseDown=${(e) => dragPane('r', e)}></div><aside class="pane r" style=${{ width: rw }} aria-label="Inspektor">${
              !selObj
                ? html`<${MlSuggestions} docId=${doc.id} docState=${doc.state} toast=${A.toast} fieldLabel=${(key) => doc.fields.find((x) => x.key === key || x.apiKey === 'global:' + key)?.label ?? SCHEMAS.find((x) => x.id === doc.schema)?.fields.find((x) => x.key === key)?.name ?? key} onShow=${(
                    s
                  ) => {
                    if (s) setPg(s.page);
                    setMlSource(s);
                  }} onAccepted=${() => A.reload(doc.id)} />`
                : null
            }${!selObj && doc.fields.length ? html`<div class="pane-h">Werte</div><div class="outline" style=${{ padding: 'var(--dv-space-xs)' }}>${doc.fields.map((fl) => html`<button key=${fl.key} onClick=${() => selectField(fl.key)}><${ValState} st=${fl.st} conf=${fl.conf} /><span class="muted" style=${{ flex: '1 1 45%' }}>${fl.label}</span><span class="num" title=${fmtVal(fl)} style=${{ flex: '0 1 auto', maxWidth: '55%', textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>${fl.st === 'missing' ? html`<span class="muted">${fl.notPresent ? 'nicht vorhanden' : 'fehlt'}</span>` : fmtVal(fl)}</span></button>`)}</div>` : null}<${Inspector} doc=${doc} o=${selObj} field=${field} cell=${cell} expert=${expert} onBack=${() => {
              setSel(null);
              setCell(null);
            }} onChange=${(patch) => {
              const o = selObj;
              if (o.pending) {
                const next = { ...o, ...patch, pending: false };
                setManual((ms) => ms.filter((m) => m.id !== o.id));
                commit(
                  'Feld markieren',
                  () => persist({ ...next, regionId: undefined }),
                  () => unpersist(current(next.id))
                );
              } else {
                const m = adopt(o);
                if (!o.manual) {
                  setSel(m.id);
                  commit(
                    'Ändern',
                    () => persist({ ...m, ...patch, regionId: undefined }),
                    () => unpersist(current(m.id))
                  );
                } else change('Ändern', o, { ...o, ...patch });
              }
            }}
              onCell=${async (r, c, text) => {
                const o = selObj;
                if (!o.manual || !o.regionId) {
                  A.toast(
                    'Erst die Tabelle übernehmen: eine Grenze verschieben oder „Im Bereich erkennen“.'
                  );
                  return;
                }
                try {
                  const reg = await editCell(doc.id, o, r, c, text);
                  if (reg)
                    setManual((ms) =>
                      ms.map((m) =>
                        m.id === o.id ? { ...regionToObject(reg, labelOf), id: o.id } : m
                      )
                    );
                } catch (e) {
                  A.toast('Nicht gespeichert: ' + e.message);
                }
              }}
              onDelete=${canRemove(selObj) ? () => removeObj(selObj) : null} /></aside>`
          : null
      }
    </div>
    <footer class="status" aria-label="Ansicht">
      <${Select} class="rsel" aria-label="Darstellung" value=${rep} set=${setRep} options=${[
        ['original', 'Original'],
        ['text', 'Erkannter Text'],
      ]} />
      <span class="sep"></span>
      <${IconBtn} n="chevron-left" s=${14} label="Vorherige Seite" disabled=${pg <= 1} onClick=${() => goTo(pg - 1)} /><span class="num">Seite ${pg} von ${source.count}</span><${IconBtn} n="chevron-right" s=${14} label="Nächste Seite" disabled=${pg >= source.count} onClick=${() => goTo(pg + 1)} />
      <span class="sep"></span>
      <${IconBtn} n="minus" s=${14} label="Verkleinern" onClick=${() => setZoom(Math.max(40, zoom - 10))} /><span class="num" style=${{ width: 40, textAlign: 'center' }}>${zoom} %</span><${IconBtn} n="plus" s=${14} label="Vergrößern" onClick=${() => setZoom(Math.min(300, zoom + 10))} />
      <${Btn} kind="sm ghost" onClick=${() => fit('page')}>Ganze Seite</${Btn}><${Btn} kind="sm ghost" onClick=${() => fit('width')}>Seitenbreite</${Btn}>
      <span class="r muted">${saving ? 'Speichert … · ' : ''}${tool === 'draw' ? `Ziehen Sie einen Bereich: ${TYPE_NAME[drawType]} · Esc beendet` : tool === 'pan' ? 'Verschieben · V für Auswahl' : selObj ? TYPE_NAME[selObj.type] + ' ausgewählt' : expert ? 'V Auswahl · B Bereich · [ ] Bereiche' : ''}</span>
    </footer>
  </div></${Fragment}>`;
}
