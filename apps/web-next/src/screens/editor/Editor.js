// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Document editor. */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';

import { writeField } from '../../api/actions.js';
import { useExtSections } from '../../components/extSection.js';
import { Badge, Btn, IconBtn, Seg, useKeydown, useNarrow } from '../../components/kit.js';
import { PaneSection } from '../../components/parts.js';
import { Select } from '../../components/select.js';
import { StateBadge } from '../../components/ui.js';
import { boxOf, dragBox, overlap } from '../../editor/geometry.js';
import { allFields, misfit, nextEmpty, textIn } from '../../editor/marks.js';
import { pageText } from '../../editor/objects.js';
import {
  dismissObject,
  editCell,
  loadRegions,
  recognizeTable,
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
import { FieldList, LabelChips, LabelField, SchemaField } from './fields.js';
import { Inspector } from './Inspector.js';
import { InvoiceData } from './InvoiceData.js';
import { MlSuggestions } from './MlSuggestions.js';
import { Outline, Thumbs } from './Outline.js';
import { FieldStrip, Group, RibbonBtn, RibbonSmall } from './Ribbon.js';
import { Resizer } from './Resizer.js';
import { TableGrid } from './TableGrid.js';
import { PageWait, useDocumentSource } from './documentSource.js';
import { exportJson } from './exportJson.js';
import { MarkCard, MarkGuide, MarkLayer, trackPointer, useWords } from './marking.js';
import { TYPE_COLOR, TYPE_NAME } from './types.js';

/* ---------- document editor ---------- */
const PW = 600;
const CORNERS = ['nw', 'ne', 'sw', 'se'];
const TABS = [
  ['home', 'Start'],
  ['fields', 'Felder'],
  ['tables', 'Tabellen'],
  ['structure', 'Struktur'],
];
/* Each tab shows the markings it works on; the others show all. */
const SHOWS = { fields: 'field', tables: 'table' };
/** Splits the given part between two lines, or the largest one. */
function split(lines, part) {
  const at = [0, ...lines, 1];
  const sizes = at.slice(1).map((v, i) => v - at[i]);
  const i = part ?? sizes.indexOf(Math.max(...sizes));
  return lines.toSpliced(i, 0, (at[i] + at[i + 1]) / 2);
}
const placeOf = (o) => ({ ...boxOf(o), page: o.page });

export function Editor({ docId, focusKey }) {
  const { S, A } = useApp();
  const sections = useExtSections('documentSections');
  const doc = S.docs.find((d) => d.id === docId);
  const [pg, setPg] = useState(1);
  const [dismissed, setDismissed] = useState([]); // recognized objects someone has deleted
  const source = useDocumentSource(doc, pg, dismissed);
  const PH = PW * (source.img?.ratio || 1.414);
  const items = pageText(source.ir, pg);
  const docSchema = SCHEMAS.find((x) => x.id === doc.schema);
  const fields = allFields(doc, docSchema);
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
    docSchema?.fields.find((f) => f.key === k)?.name ||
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
  const [keptTab, setTab] = usePersisted('ed.tab', 'fields');
  const tab = TABS.some(([id]) => id === keptTab) ? keptTab : 'home';
  // Reading and confirming values needs no tools; the ribbon and structure view come with "Bearbeiten".
  const [expert, setExpert] = usePersisted('ed.expert', false);
  const [ribbonOpen, setRibbonOpen] = usePersisted('ed.ribbon', true);
  const [leftOpen, setLeftOpen] = usePersisted('ed.left', true);
  const [rightOpen, setRightOpen] = usePersisted('ed.right', true);
  // Beside both panes a narrow window has no room for the page, so one gives way to the other.
  const narrow = useNarrow(1100);
  const leftShown = leftOpen && !(narrow && rightOpen);
  const toggleLeft = () => {
    setLeftOpen(!leftShown);
    if (narrow && !leftShown) setRightOpen(false);
  };
  const [lw, setLw] = usePersisted('ed.lw', 230);
  const [rw, setRw] = usePersisted('ed.rw', 320);
  // Fits the page width until someone chooses a zoom; a narrow window is no reason to remember one.
  const [chosen, setChosen] = usePersisted('ed.zoom.chosen', null);
  const [fitted, setFitted] = useState(100);
  const zoom = chosen ?? fitted;
  const setZoom = (z) => setChosen(typeof z === 'function' ? z(zoom) : z);
  const [chosenRep, setRep] = useState('original');
  const eInvoice = !!doc.api?.eInvoiceAvailable;
  const rep = chosenRep === 'invoice' && !eInvoice ? 'original' : chosenRep;
  const [tool, setTool] = useState('select');
  const [drawType, setDrawType] = useState('table');
  const [showAnn, setShowAnn] = usePersisted('ed.ann', true);
  const [sel, setSel] = useState(() => (focusKey ? 'f-' + focusKey : null));
  const [cell, setCell] = useState(null);
  const [arm, setArm] = useState(null); // { key, done, empty }: the field the next marked place is for
  const [mark, setMark] = useState(null); // { page, box, key } a marked place waiting for an answer
  const markRef = useRef(null);
  const reveal = useRef(false); // the chosen marking may lie outside the visible part of the page
  const [drag, setDrag] = useState(null); // { id, box, lines } while a marking or a line is moved
  const [mlSource, setMlSource] = useState(null); // source box of a suggestion being reviewed
  const [leftTab, setLeftTab] = useState('outline');
  const sheetRef = useRef(null);
  const viewerRef = useRef(null);
  const words = useWords(doc.id, pg, expert, doc.state);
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
    (virtualKey && fields.some((x) => x.key === virtualKey)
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
    reveal.current = true;
    setSel(o ? o.id : 'f-' + key);
    setCell(null);
  };
  useEffect(() => {
    if (!reveal.current || !sel) return;
    reveal.current = false;
    viewerRef.current.querySelector('.ann.sel')?.scrollIntoView({ block: 'nearest' });
  }, [sel, pg]);
  /* ---- marking fields ---- */
  const stopTool = () => {
    setTool('select');
    setArm(null);
    setMark(null);
  };
  const draw = (type) => {
    setDrawType(type);
    setTool('draw');
    setArm(null);
    setMark(null);
    setShowAnn(true);
    setRep('original');
  };
  /** The next place shown in the document belongs to this field. */
  const armField = (key, done = []) => {
    draw('field');
    selectField(key);
    setArm({ key, done, empty: fields.find((f) => f.key === key).value == null });
  };
  /** A field was chosen in a list: shows its place, or asks for it while there is no value yet. */
  const openField = (key) => {
    const f = fields.find((x) => x.key === key);
    if (expert && f.value == null && !f.notPresent) {
      setTab('fields');
      armField(key);
      return;
    }
    stopTool();
    selectField(key);
  };
  const goOn = (key) => {
    const done = [...(arm?.done ?? []), key];
    const next = nextEmpty(fields, key, done);
    if (next) armField(next, done);
    else stopTool();
  };
  // The value may also be typed beside the page or declared absent; then the next field is up.
  const armed = arm && fields.find((f) => f.key === arm.key);
  const answered = !!arm?.empty && (armed.value != null || !!armed.notPresent);
  useEffect(() => {
    if (answered) goOn(arm.key);
  }, [answered]);
  /** Stores a marked place as the place of a field; its value is what stands there, or `value`. */
  function saveMark(key, { page, box }, value) {
    const fl = fields.find((f) => f.key === key);
    const prev = [...manualRef.current, ...source.objs].find(
      (o) => o.type === 'field' && o.key === key
    );
    const after = {
      ...prev,
      ...box,
      page,
      id: prev?.manual ? prev.id : 'm-' + uid(),
      type: 'field',
      manual: true,
      key,
      apiKey: prev?.apiKey ?? fl.apiKey,
      label: fl.label,
      value,
    };
    commit(
      `„${fl.label}“ markieren`,
      () => putBox(after),
      () => {
        if (prev?.manual) return putBox({ ...prev, value: fl.raw ?? '' });
        // Removing the marking removes the value too, so an earlier one is written again.
        writes.current = writes.current
          .then(() => unpersist(current(after.id)))
          .then(() => fl.raw != null && restoreValue(fl))
          .catch(() => {});
      }
    );
    setMark(null);
    setSel(after.id);
    if (arm && fl.value == null) goOn(key);
    else if (arm) stopTool();
  }
  async function restoreValue(fl) {
    await writeField(doc.id, fl.apiKey, fl.raw, fl.st === 'confirmed', fl.conf);
    await A.reload(doc.id);
  }
  const field = selObj?.type === 'field' ? fields.find((x) => x.key === selObj.key) : null;
  const scale = zoom / 100;
  const busy = ['processing', 'queued', 'uploaded'].includes(doc.state);

  // A recognized field is marked as "Nicht vorhanden" instead; its value belongs to the schema.
  const canRemove = (o) => !!o && !o.virtual && (o.manual || o.type !== 'field');
  const goTo = (n) => {
    setPg(n);
    setMark(null);
    if (!arm) setSel(null);
    setCell(null);
  };

  const commit = (label, apply, revert) => {
    apply();
    setHist((h) => ({ past: [...h.past, { label, apply, revert }], future: [] }));
  };
  const undo = () => {
    const last = hist.past.at(-1);
    if (!last) return;
    last.revert();
    A.toast('Rückgängig: ' + last.label);
    setHist({ past: hist.past.slice(0, -1), future: [last, ...hist.future] });
  };
  const redo = () => {
    const [next, ...future] = hist.future;
    if (!next) return;
    next.apply();
    setHist({ past: [...hist.past, next], future });
  };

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
    if (k === 'v' || k === 'escape') stopTool();
    else if (k === 'b' && expert) draw(SHOWS[tab] ?? drawType);
    else if (k === 'h') {
      stopTool();
      setTool('pan');
    } else if (k === 'n' && expert) nextOpen();
    else if (k === '[' && expert) toggleLeft();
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
    if (e.target === sheetRef.current) {
      setSel(null);
      setCell(null);
    }
  }
  // A place was marked with the active tool, or without one while the fields are open.
  function onMark(box) {
    if (tool !== 'draw' || drawType === 'field') {
      const place = { page: pg, box };
      if (arm && !misfit(armed, textIn(words, box))) saveMark(arm.key, place);
      else setMark({ ...place, key: arm?.key });
      return;
    }
    const o = {
      id: 'm-' + uid(),
      type: drawType,
      page: pg,
      ...box,
      label: TYPE_NAME[drawType] + ' (manuell)',
      manual: true,
      ...(drawType === 'table'
        ? { cols: [0.5], rows: [0.5], roles: { 0: 'header' }, semantic: 'Nicht zugeordnet' }
        : {}),
      ...(drawType === 'heading' ? { level: 2 } : {}),
      ...(drawType === 'image' ? { meta: { kind: 'Bild' } } : {}),
    };
    // Rows and columns come from the words in the area; without words the halves are a start.
    const reads = drawType === 'table' && textIn(words, box);
    commit(
      TYPE_NAME[drawType] + ' anlegen',
      () => (reads ? readTable(o) : persist({ ...o, regionId: undefined })).catch(() => {}),
      () => unpersist(current(o.id))
    );
    setSel(o.id);
    setCell(null);
    // A table is worked on next; of the others there are often several.
    if (drawType === 'table') {
      stopTool();
      setTab('tables');
    }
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
      setDrag(null);
      if (box && ev.type === 'pointerup')
        place(o, box, grab === 'move' ? 'Verschieben' : 'Größe ändern');
    };
    trackPointer(mv, end);
  }
  // Box changes show at once and are written one after another, so a second one finds the region
  // the first one created. A failed one goes back.
  function putBox(o) {
    const prev = current(o.id);
    setManual((ms) =>
      prev ? ms.map((m) => (m.id === o.id ? { ...m, ...placeOf(o) } : m)) : [...ms, o]
    );
    writes.current = writes.current
      .then(() =>
        persist({ ...o, regionId: current(o.id)?.regionId }, () => boxOf(current(o.id) ?? o))
      )
      .catch(() =>
        setManual((ms) =>
          prev
            ? ms.map((m) => (m.id === o.id ? { ...m, ...placeOf(prev) } : m))
            : ms.filter((m) => m.id !== o.id)
        )
      );
  }
  function place(o, box, label) {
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
  const joined =
    cell &&
    selObj?.type === 'table' &&
    (selObj.merges ?? []).find((m) => m.r === cell.r && m.c === cell.c);
  const rowRole = cell && selObj?.type === 'table' ? selObj.roles?.[cell.r] : null;
  function tableOp(op) {
    const t = selObj;
    if (!t || t.type !== 'table') return;
    const cur = { cols: t.cols, rows: t.rows, merges: t.merges || [], roles: t.roles || {} };
    let next = { ...cur };
    if (op === 'addcol') next.cols = split(cur.cols, cell?.c);
    if (op === 'addrow') next.rows = split(cur.rows, cell?.r);
    if (op === 'delcol' && cell && cur.cols.length)
      next.cols = cur.cols.filter((_, i) => i !== Math.min(cell.c, cur.cols.length - 1));
    if (op === 'delrow' && cell && cur.rows.length)
      next.rows = cur.rows.filter((_, i) => i !== Math.min(cell.r, cur.rows.length - 1));
    if (op === 'merge' && canMerge) next.merges = [...cur.merges, { r: cell.r, c: cell.c, cs: 2 }];
    if (op === 'split' && joined) next.merges = cur.merges.filter((m) => m !== joined);
    if (op.startsWith('role:') && cell)
      next.roles = { ...cur.roles, [cell.r]: rowRole === op.slice(5) ? 'data' : op.slice(5) };
    const label =
      {
        addcol: 'Spaltengrenze',
        addrow: 'Zeilengrenze',
        delcol: 'Spaltengrenze löschen',
        delrow: 'Zeilengrenze löschen',
        merge: 'Zellen verbinden',
        split: 'Zelle teilen',
      }[op] || 'Zellrolle';
    editTable(t, next, label);
  }
  // Like a moved marking: shown at once, written in order, taken back when it fails.
  function putTable(o) {
    const prev = current(o.id);
    // The object may come from the history: it is stored on top of the region there is now.
    setManual((ms) =>
      prev
        ? ms.map((m) => (m.id === o.id ? { ...m, ...o, regionId: m.regionId } : m))
        : [...ms, { ...o, regionId: undefined }]
    );
    writes.current = writes.current
      .then(() => persist({ ...o, regionId: current(o.id)?.regionId }))
      .catch(() =>
        setManual((ms) =>
          prev ? ms.map((m) => (m.id === o.id ? prev : m)) : ms.filter((m) => m.id !== o.id)
        )
      );
  }
  function editTable(t, next, label) {
    const before = adopt(t);
    if (!t.manual) setSel(before.id);
    commit(
      label,
      () => putTable({ ...before, ...next }),
      () => {
        if (t.manual) putTable(before);
        else
          writes.current = writes.current.then(() => unpersist(current(before.id))).catch(() => {});
      }
    );
  }
  /** Moves an inner line of a table; it stays between its neighbours. */
  function dragLine(e, t, axis, i) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const [lo, hi] = [t[axis][i - 1] ?? 0, t[axis][i + 1] ?? 1];
    const gap = Math.min(0.01, (hi - lo) / 4);
    let lines = null;
    const mv = (ev) => {
      const p = pt(ev);
      const v = axis === 'cols' ? (p.x - t.x) / t.w : (p.y - t.y) / t.h;
      lines = { [axis]: t[axis].with(i, Math.min(hi - gap, Math.max(lo + gap, v))) };
      setDrag({ id: t.id, box: t, lines });
    };
    const end = (ev) => {
      setDrag(null);
      if (lines && ev.type === 'pointerup') editTable(t, lines, 'Grenze verschieben');
    };
    trackPointer(mv, end);
  }
  /** Rows and columns of a drawn table from the words inside it. */
  async function readTable(t) {
    setSaving((n) => n + 1);
    try {
      const region = await recognizeTable(doc.id, { ...t, regionId: current(t.id)?.regionId });
      const next = region ? { ...regionToObject(region, labelOf), id: t.id } : t;
      setManual((ms) =>
        ms.some((m) => m.id === t.id) ? ms.map((m) => (m.id === t.id ? next : m)) : [...ms, next]
      );
      return next;
    } catch (e) {
      A.toast('Erkennung im Bereich fehlgeschlagen: ' + e.message);
      throw e;
    } finally {
      setSaving((n) => n - 1);
    }
  }
  async function recognizeInRegion() {
    const t = selObj;
    const m = adopt(t);
    const next = await readTable(m).catch(() => null);
    if (!next) return;
    setSel(m.id);
    setCell(null);
    // Undoable like any other change: undo restores the boundaries drawn before.
    setHist((h) => ({
      past: [
        ...h.past,
        {
          label: 'Im Bereich erkennen',
          apply: () => putTable(next),
          revert: () => {
            if (t.manual) putTable(t);
            else
              writes.current = writes.current.then(() => unpersist(current(m.id))).catch(() => {});
          },
        },
      ],
      future: [],
    }));
  }
  async function writeCell(r, c, text) {
    const o = selObj;
    const old = (o.grid ?? [o.head ?? [], ...(o.cells ?? [])])[r]?.[c] ?? '';
    const m = adopt(o);
    const put = (t) => {
      writes.current = writes.current
        .then(async () => {
          // A recognized table becomes the document's own with its first change.
          const own = current(m.id) ?? (await persist({ ...m, regionId: undefined }));
          const reg = await editCell(doc.id, own, r, c, t);
          if (reg)
            setManual((ms) =>
              ms.map((x) => (x.id === m.id ? { ...regionToObject(reg, labelOf), id: m.id } : x))
            );
        })
        .catch((e) => A.toast('Nicht gespeichert: ' + e.message));
    };
    if (!o.manual) setSel(m.id);
    commit(
      'Zelle ändern',
      () => put(text),
      () => put(old)
    );
  }
  function nextOpen() {
    const at = openFields.findIndex((x) => x.key === field?.key);
    const nx = openFields[(at + 1) % openN];
    if (nx) openField(nx.key);
    else A.toast('Keine offenen Werte mehr in diesem Dokument.');
  }

  /* ---- ribbon content ---- */
  const openFields = doc.fields.filter(needsLook);
  const openN = openFields.length;
  const tools = html`<${Group} cap="Werkzeug"><${RibbonBtn} ic="mouse-pointer-2" l="Auswahl" k="V" on=${tool === 'select'} run=${stopTool} /><${RibbonBtn} ic="hand" l="Verschieben" k="H" on=${tool === 'pan'} run=${() => {
    stopTool();
    setTool('pan');
  }} /></${Group}>`;
  const history = html`<${Group} cap="Verlauf"><div class="rcol"><${RibbonSmall} ic="undo-2" l="Rückgängig" dis=${!hist.past.length} why="Nichts rückgängig zu machen" run=${undo} /><${RibbonSmall} ic="redo-2" l="Wiederholen" dis=${!hist.future.length} why="Nichts zu wiederholen" run=${redo} /></div></${Group}>`;
  const drawAs = html`<${Group} cap="Neuer Bereich als"><${Seg} label="Neuer Bereich als" value=${tool === 'draw' ? drawType : null} set=${draw} items=${[
    'heading',
    'text',
    'field',
    'table',
    'image',
  ].map((t) => [
    t,
    html`<span class="state-dot" style=${{ background: TYPE_COLOR[t] }}></span>${TYPE_NAME[t]}`,
  ])} /></${Group}>`;
  const isTable = selObj?.type === 'table';
  const fieldOpen = field && !['confirmed', 'corrected'].includes(field.st);
  const bands = {
    home: html`${history}${tools}<${Group} cap="Einordnen"><div class="rcol" style=${{ gap: 'var(--dv-space-2xs)' }}>
        <${SchemaField} doc=${doc} cls="rsel" prefix="Schema: " />
        <${LabelField} doc=${doc} cls="rsel" /></div>
        <div class="rchips">${doc.labels.length ? html`<${LabelChips} doc=${doc} />` : html`<span class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>Keine Labels</span>`}</div></${Group}>
      <${Group} cap="Anzeigen"><${RibbonBtn} ic=${showAnn ? 'eye' : 'eye-off'} l="Markierungen" on=${showAnn} run=${() => setShowAnn(!showAnn)} /></${Group}>
      <${Group} cap="Dokument"><${RibbonBtn} ic="refresh-cw" l="Neu analysieren" dis=${busy} why="Eine Analyse läuft bereits. Sie wird nicht doppelt gestartet." run=${() => A.retry(doc.id)} /><${RibbonBtn} ic="send" l="Veröffentlichen" dis=${doc.state !== 'ready' || !docSchema} why=${!docSchema ? 'Ordnen Sie zuerst ein Schema zu.' : doc.state === 'published' ? 'Bereits veröffentlicht; neue Korrekturen erzeugen eine neue Fassung.' : 'Erst alle Pflichtfelder bestätigen.'} run=${() => A.publish(doc.id)} /><${RibbonBtn} ic="download" l="Exportieren" run=${() => exportJson(doc, docSchema, allObjs)} /></${Group}>`,
    fields: docSchema
      ? html`${history}<${Group} cls="wide" cap="Felder: Anklicken und im Dokument zeigen, oder gleich das Wort im Dokument anklicken"><${FieldStrip} fields=${fields} value=${field?.key} pick=${openField} /></${Group}>
      <${Group} cap=${field ? field.label : 'Gewähltes Feld'}><div class="rcol"><${RibbonSmall} ic="crosshair" l=${field && field.value == null ? 'Markieren' : 'Neu markieren'} on=${!!arm} dis=${!field} why="Wählen Sie zuerst ein Feld." run=${() => (arm ? stopTool() : armField(field.key))} /><${RibbonSmall} ic="check" l="Bestätigen" k="Enter" dis=${!fieldOpen || field.value == null || field.bad} why=${!field ? 'Wählen Sie zuerst ein Feld.' : field.value == null ? 'Das Feld hat noch keinen Wert.' : field.bad ? 'Der Wert passt nicht zum Feld.' : 'Wert ist bereits bestätigt.'} run=${() => A.decide(doc.id, field.key, 'confirm')} /></div><div class="rcol"><${RibbonSmall} ic="circle-off" l="Nicht vorhanden" dis=${!field || field.optional || field.notPresent} why=${field ? 'Das Feld hat keinen Wert und braucht auch keinen.' : 'Wählen Sie zuerst ein Feld.'} run=${() => {
        stopTool();
        A.decide(doc.id, field.key, 'absent');
      }} /><${RibbonSmall} ic="list-checks" l="Nächster offener" k="N" dis=${!openN} why="Keine offenen Werte mehr in diesem Dokument." run=${nextOpen} /></div></${Group}>`
      : html`${history}<${Group} cap="Die Felder kommen aus dem Schema"><${SchemaField} doc=${doc} cls="rsel" /></${Group}>`,
    tables: html`${history}<${Group} cap="Anlegen"><${RibbonBtn} ic="table-2" l="Tabelle zeichnen" on=${tool === 'draw' && drawType === 'table'} run=${() => draw('table')} /><${RibbonBtn} ic="wand-sparkles" l="Im Bereich erkennen" dis=${!isTable} why="Zeichnen oder wählen Sie zuerst eine Tabelle." run=${recognizeInRegion} /></${Group}>
      <${Group} cap="Grenzen"><div class="rcol"><${RibbonSmall} ic="between-vertical-start" l="Spalte teilen" dis=${!isTable} why="Wählen Sie eine Tabelle." run=${() => tableOp('addcol')} /><${RibbonSmall} ic="between-horizontal-start" l="Zeile teilen" dis=${!isTable} why="Wählen Sie eine Tabelle." run=${() => tableOp('addrow')} /></div><div class="rcol"><${RibbonSmall} ic="eraser" l="Spaltengrenze weg" dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('delcol')} /><${RibbonSmall} ic="eraser" l="Zeilengrenze weg" dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('delrow')} /></div></${Group}>
      <${Group} cap="Zellen"><div class="rcol"><${RibbonSmall} ic="merge" l="Verbinden" dis=${!canMerge} why=${cell ? 'Rechts davon gibt es keine freie Zelle.' : 'Wählen Sie eine Zelle.'} run=${() => tableOp('merge')} /><${RibbonSmall} ic="split" l="Teilen" dis=${!joined} why="Wählen Sie eine verbundene Zelle." run=${() => tableOp('split')} /></div><div class="rcol"><${RibbonSmall} ic="heading" l="Kopfzeile" on=${rowRole === 'header'} dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('role:header')} /><${RibbonSmall} ic="sigma" l="Summenzeile" on=${rowRole === 'total'} dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('role:total')} /></div></${Group}>`,
    structure: html`${history}${tools}${drawAs}<${Group} cap="Gliederung"><${RibbonBtn} ic="list-tree" l="Gliederung" on=${leftShown && leftTab === 'outline'} run=${() => {
      if (!leftShown) toggleLeft();
      setLeftTab('outline');
    }} /></${Group}>`,
  };
  const firstOpen = doc.dupOf ? null : openFields[0];

  /* ---- marking on the page ---- */
  // While the fields are open every word can be marked at once, without choosing a tool first.
  const marking =
    expert && (tool === 'draw' || (tool === 'select' && tab === 'fields' && !!docSchema));
  const readsWords = tool !== 'draw' || drawType === 'field';
  const markHere = marking && mark?.page === pg ? mark : null;
  const only = !expert || (tool === 'draw' && drawType === 'field') ? 'field' : SHOWS[tab];
  const shown = objs.filter((o) => !only || o.type === only || o.id === sel);
  const guide = html`<${MarkGuide}
    title=${(armed ? armed.label : TYPE_NAME[drawType]) + ':'}
    acts=${html`${
      armed
        ? html`<${Btn} kind="sm" onClick=${() => goOn(arm.key)}>Überspringen</${Btn}>${
            armed.optional || armed.value != null
              ? null
              : html`<${Btn} kind="sm" onClick=${() => {
                  A.decide(doc.id, arm.key, 'absent');
                }}>Nicht vorhanden</${Btn}>`
          }`
        : null
    }<${Btn} kind="sm" onClick=${stopTool}>Beenden</${Btn}>`}
    >${drawType === 'field' ? 'Wort anklicken oder Bereich ziehen' : 'Bereich ziehen'}</${MarkGuide}
  >`;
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
        ${eInvoice ? html`<${Btn} kind="sm" icon="receipt-text" aria-pressed=${rep === 'invoice'} title="Was in der XML-Datei der E-Rechnung steht" onClick=${() => setRep(rep === 'invoice' ? 'original' : 'invoice')}>Rechnungsdaten</${Btn}>` : null}
        <${Btn} kind="sm" icon=${expert ? 'check' : 'pencil-ruler'} aria-pressed=${expert} title="Werkzeuge für Felder, Tabellen und Struktur" onClick=${() => {
          setExpert(!expert);
          stopTool();
          if (expert && selObj && selObj.type !== 'field') setSel(null);
        }}>${expert ? 'Fertig' : 'Bearbeiten'}</${Btn}>
        ${expert ? null : html`<${IconBtn} n="panel-right" label="Werte ein/aus" aria-pressed=${rightOpen} onClick=${() => setRightOpen(!rightOpen)} title="Werte ( ] )" />`}
        <a class="icon" href=${`/api/v1/documents/${doc.id}/content`} download=${doc.file} aria-label="Original herunterladen" title="Original herunterladen"><${Icon} n="download" s=${18} /></a>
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
                ([id, l]) =>
                  html`<button
                    key=${id}
                    role="tab"
                    aria-selected=${tab === id}
                    class=${'rtab' + (tab === id ? ' on' : '')}
                    onClick=${() => {
                      setTab(id);
                      stopTool();
                      if (!ribbonOpen) setRibbonOpen(true);
                      // One table on the page needs no choosing: its tools work at once.
                      const tables = objs.filter((o) => o.type === 'table');
                      if (id === 'tables' && selObj?.type !== 'table' && tables.length === 1)
                        setSel(tables[0].id);
                    }}
                  >
                    ${l}${id === 'fields' && openN ? html`<span class="n num" title="Offene Werte">${openN}</span>` : null}
                  </button>`
              )}
              <span class="r">
                <${IconBtn}
                  n="panel-left"
                  label="Strukturbereich ein/aus"
                  aria-pressed=${leftShown}
                  onClick=${toggleLeft}
                  title="Struktur ( [ )"
                />
                <${IconBtn}
                  n="panel-right"
                  label="Inspektor ein/aus"
                  aria-pressed=${rightOpen}
                  onClick=${() => setRightOpen(!rightOpen)}
                  title="Inspektor ( ] )"
                />
                <${IconBtn}
                  n=${ribbonOpen ? 'chevron-up' : 'chevron-down'}
                  label=${ribbonOpen ? 'Ribbon einklappen' : 'Ribbon ausklappen'}
                  onClick=${() => setRibbonOpen(!ribbonOpen)}
                  title="Ribbon ein/aus"
                />
              </span>
            </div>
            <div class="band" role="tabpanel">${bands[tab]}</div>
          </div>`
        : null
    }
    ${
      doc.state !== 'ready' && doc.state !== 'published' && doc.state !== 'review'
        ? html`<div class="proc" role="status">
            <span class="stages" style=${{ width: 220, flex: 'none' }}
              >${STAGES.map((s, i) => html`<span key=${s} title=${s} class=${doc.state === 'failed' && i === procIdx ? 'fail' : i < procIdx ? 'done' : i === procIdx && doc.state === 'processing' ? 'run' : ''}></span>`)}</span
            >
            <span
              >${doc.state === 'failed' ? doc.note : doc.state === 'partial' ? doc.note || 'Text und Layout fertig; Felder nur teilweise.' : doc.state === 'processing' ? `Analyse läuft: ${STAGES[procIdx]}. Sie können weiterarbeiten; manuelle Bereiche bleiben erhalten.` : 'Wartet auf einen freien Analyse-Platz.'}</span
            >
            ${doc.state === 'failed' ? html`<${Btn} kind="sm" style=${{ marginLeft: 'auto' }} onClick=${() => A.retry(doc.id)}>Erneut versuchen</${Btn}>` : null}
            ${
              doc.state === 'partial'
                ? html`<${Btn} kind="sm" style=${{ marginLeft: 'auto' }} onClick=${() => {
                    setExpert(true);
                    setTab('fields');
                  }}>Manuell strukturieren</${Btn}>`
                : null
            }
          </div>`
        : null
    }
    <div class="edbody">
      ${
        expert && leftShown
          ? html`<aside class="pane l" style=${{ width: lw }} aria-label="Struktur">
                <div class="ptabs">
                  ${[
                    ['pages', 'Seiten'],
                    ['outline', 'Gliederung'],
                    ['fields', 'Felder'],
                  ].map(
                    ([id, l]) =>
                      html`<button
                        key=${id}
                        class=${'chip' + (leftTab === id ? ' on' : '')}
                        onClick=${() => setLeftTab(id)}
                      >
                        ${l}
                      </button>`
                  )}
                </div>
                ${
                  leftTab === 'pages'
                    ? source.status === 'ready'
                      ? html`<${Thumbs}
                          count=${source.count}
                          page=${pg}
                          load=${source.thumb}
                          onOpen=${goTo}
                        />`
                      : null
                    : leftTab === 'fields'
                      ? html`<div class="outline" style=${{ padding: 'var(--dv-space-xs)' }}>
                          ${
                            fields.length
                              ? html`<${FieldList}
                                  fields=${fields}
                                  value=${field?.key}
                                  pick=${(key) => {
                                    setTab('fields');
                                    openField(key);
                                  }}
                                />`
                              : html`<div class="empty" style=${{ padding: 'var(--dv-space-lg)' }}>
                                  <p>Keine Felder. Ordnen Sie zuerst ein Schema zu.</p>
                                </div>`
                          }
                        </div>`
                      : html`<${Outline}
                          objs=${allObjs}
                          count=${source.count}
                          page=${pg}
                          sel=${sel}
                          onPage=${goTo}
                          onPick=${(o) => {
                            if (o.page !== pg) setPg(o.page);
                            reveal.current = true;
                            setSel(o.id);
                            setCell(null);
                          }}
                        />`
                }
              </aside>
              <${Resizer} label="Struktur-Breite" width=${lw} set=${setLw} />`
          : null
      }
      <div class="viewer-w">
      ${tool === 'draw' ? guide : null}
      <div class=${'viewer' + (expert ? ' tools' : '')} ref=${viewerRef} style=${{ cursor: tool === 'draw' ? 'crosshair' : tool === 'pan' ? 'grab' : 'default' }}>
        ${
          rep === 'invoice'
            ? html`<${InvoiceData} docId=${doc.id} docState=${doc.state} />`
            : rep === 'text'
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
                    marking
                      ? html`<${MarkLayer}
                          key=${pg}
                          words=${words}
                          reads=${readsWords}
                          armed=${tool === 'draw'}
                          field=${armed}
                          open=${markHere?.box}
                          anchor=${markRef}
                          onMark=${onMark}
                          onBlank=${() => {
                            setSel(null);
                            setCell(null);
                          }}
                        />`
                      : null
                  }
                  ${
                    (showAnn || !expert) &&
                    shown.map((o) => {
                      const fl = o.type === 'field' ? fields.find((x) => x.key === o.key) : null;
                      const st = fl ? fl.st : o.proposal ? 'suggested' : 'ok';
                      const color = TYPE_COLOR[o.type];
                      const b = drag?.id === o.id ? drag.box : o;
                      return html`<div
                        key=${o.id}
                        class=${'ann' + (sel === o.id ? ' sel' : '') + (b.x > 0.6 ? ' end' : '') + (st === 'suggested' || (fl && needsLook(fl)) ? ' st-suggested' : '')}
                        style=${{ left: b.x * 100 + '%', top: b.y * 100 + '%', width: b.w * 100 + '%', height: b.h * 100 + '%', borderColor: color, color, pointerEvents: tool === 'draw' ? 'none' : 'auto', background: fl && fl.st === 'missing' ? 'repeating-linear-gradient(45deg,transparent 0 4px,var(--dv-color-danger-soft) 4px 8px)' : undefined }}
                        onPointerDown=${(e) => startDrag(e, o, 'move')}
                        onMouseDown=${(e) => {
                          if (tool === 'select') {
                            e.stopPropagation();
                            setSel(o.id);
                            if (o.type !== 'table') setCell(null);
                            if (o.type === 'field') setTab((t) => (t === 'home' ? 'fields' : t));
                          }
                        }}
                        title=${TYPE_NAME[o.type] + ': ' + o.label}
                      >
                        ${sel === o.id ? html`<span class="tag" style=${{ background: color }}>${TYPE_NAME[o.type]} · ${o.label}${fl && drag?.id === o.id ? ` · ${textIn(words, b) || 'Kein Text'}` : fl ? ' · ' + ({ confirmed: 'bestätigt', corrected: 'korrigiert', missing: 'fehlt', rejected: 'verworfen' }[fl.st] || pct(fl.conf)) : ''}</span>` : null}
                        ${
                          o.type === 'table' &&
                          html`<${TableGrid}
                            table=${{ ...o, ...(drag?.id === o.id ? drag.lines : null) }}
                            open=${sel === o.id}
                            cell=${cell}
                            onCell=${(next) => {
                              setSel(o.id);
                              setCell(next);
                              if (expert) setTab('tables');
                            }}
                            onLine=${expert && tool === 'select' ? (e, axis, i) => dragLine(e, o, axis, i) : null}
                            dropLine=${(axis, i) => {
                              setCell(null);
                              editTable(
                                o,
                                { [axis]: o[axis].toSpliced(i, 1) },
                                axis === 'cols' ? 'Spaltengrenze löschen' : 'Zeilengrenze löschen'
                              );
                            }}
                          />`
                        }
                        ${sel === o.id && tool === 'select' ? CORNERS.map((c) => html`<span key=${c} class=${'h ' + c} data-corner=${c} onPointerDown=${(e) => startDrag(e, o, c)}></span>`) : null}
                      </div>`;
                    })
                  }
                  ${mlSource && mlSource.page === pg ? html`<div class="draw" data-ml-source style=${{ left: mlSource.bbox[0] * 100 + '%', top: mlSource.bbox[1] * 100 + '%', width: (mlSource.bbox[2] - mlSource.bbox[0]) * 100 + '%', height: (mlSource.bbox[3] - mlSource.bbox[1]) * 100 + '%', pointerEvents: 'none' }}></div>` : null}
                </div>`
        }
      </div>
      ${
        markHere
          ? html`<${MarkCard}
              key=${JSON.stringify(mark.box)}
              anchor=${markRef}
              text=${textIn(words, mark.box)}
              fields=${fields}
              field=${fields.find((f) => f.key === mark.key)}
              missing=${html`<p class="pop-p">Fehlt ein Feld? <a href=${BASE + 'schema/' + docSchema?.id}>Schema öffnen</a></p>`}
              save=${(key, value) => saveMark(key, mark, value)}
              close=${() => setMark(null)}
            />`
          : null
      }
      </div>
      ${
        rightOpen
          ? html`<${Resizer} label="Inspektor-Breite" width=${rw} set=${setRw} right />
              <aside class="pane r" style=${{ width: rw }} aria-label="Inspektor">
                ${
                  !selObj
                    ? html`<${MlSuggestions}
                        docId=${doc.id}
                        docState=${doc.state}
                        toast=${A.toast}
                        fieldLabel=${(key) => doc.fields.find((x) => x.key === key || x.apiKey === 'global:' + key)?.label ?? SCHEMAS.find((x) => x.id === doc.schema)?.fields.find((x) => x.key === key)?.name ?? key}
                        onShow=${(s) => {
                          if (s) setPg(s.page);
                          setMlSource(s);
                        }}
                        onAccepted=${() => A.reload(doc.id)}
                      />`
                    : null
                }${!selObj && fields.length ? html`<${PaneSection} title="Werte"><div class="outline"><${FieldList} fields=${expert ? fields : doc.fields} pick=${openField} /></div></${PaneSection}>` : null}<${Inspector}
                  sections=${sections}
                  doc=${doc}
                  o=${selObj}
                  field=${field}
                  cell=${cell}
                  expert=${expert}
                  onBack=${() => {
                    setSel(null);
                    setCell(null);
                  }}
                  onChange=${(patch) => {
                    const o = selObj;
                    if (o.type === 'table') return editTable(o, patch, 'Ändern');
                    const m = adopt(o);
                    if (!o.manual) {
                      setSel(m.id);
                      commit(
                        'Ändern',
                        () => persist({ ...m, ...patch, regionId: undefined }),
                        () => unpersist(current(m.id))
                      );
                    } else change('Ändern', o, { ...o, ...patch });
                  }}
                  onCell=${writeCell}
                  onDelete=${canRemove(selObj) ? () => removeObj(selObj) : null}
                />
              </aside>`
          : null
      }
    </div>
    <footer class="status" aria-label="Ansicht">
      <${Select} class="rsel" aria-label="Darstellung" value=${rep} set=${setRep} options=${[
        ['original', 'Original'],
        ['text', 'Erkannter Text'],
        ...(eInvoice ? [['invoice', 'Rechnungsdaten']] : []),
      ]} />
      ${
        rep === 'invoice'
          ? null
          : html`<span class="sep"></span>
      <${IconBtn} n="chevron-left" s=${14} label="Vorherige Seite" disabled=${pg <= 1} onClick=${() => goTo(pg - 1)} /><span class="num">Seite ${pg} von ${source.count}</span><${IconBtn} n="chevron-right" s=${14} label="Nächste Seite" disabled=${pg >= source.count} onClick=${() => goTo(pg + 1)} />
      <span class="sep"></span>
      <${IconBtn} n="minus" s=${14} label="Verkleinern" onClick=${() => setZoom(Math.max(40, zoom - 10))} /><span class="num" style=${{ width: 40, textAlign: 'center' }}>${zoom} %</span><${IconBtn} n="plus" s=${14} label="Vergrößern" onClick=${() => setZoom(Math.min(300, zoom + 10))} />
      <${Btn} kind="sm ghost" onClick=${() => fit('page')}>Ganze Seite</${Btn}><${Btn} kind="sm ghost" onClick=${() => fit('width')}>Seitenbreite</${Btn}>`
      }
      <span class="r muted">${saving ? 'Speichert … · ' : ''}${tool === 'draw' ? `Ziehen Sie einen Bereich: ${TYPE_NAME[drawType]} · Esc beendet` : tool === 'pan' ? 'Verschieben · V für Auswahl' : selObj ? TYPE_NAME[selObj.type] + ' ausgewählt' : marking ? 'Wort anklicken oder Bereich ziehen' : ''}</span>
    </footer>
  </div></${Fragment}>`;
}
