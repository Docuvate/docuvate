// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Changes to a table on the page. Each shows at once, is written in order and can be undone. */
import { editCell, recognizeTable, regionToObject } from '../../editor/regions.js';
import { trackPointer } from './marking.js';

/** `table`: the chosen one; the rest is what the editor keeps about its objects. */
export function tableEdits({
  docId,
  table,
  toast,
  labelOf,
  current,
  adopt,
  persist,
  unpersist,
  commit,
  writes,
  pt,
  setManual,
  setSel,
  setCell,
  setDrag,
  setHist,
  setSaving,
}) {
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
      const region = await recognizeTable(docId, { ...t, regionId: current(t.id)?.regionId });
      const next = region ? { ...regionToObject(region, labelOf), id: t.id } : t;
      setManual((ms) =>
        ms.some((m) => m.id === t.id) ? ms.map((m) => (m.id === t.id ? next : m)) : [...ms, next]
      );
      return next;
    } catch (e) {
      toast('Erkennung im Bereich fehlgeschlagen: ' + e.message);
      throw e;
    } finally {
      setSaving((n) => n - 1);
    }
  }
  async function recognizeInRegion() {
    const t = table;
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
    const o = table;
    const old = (o.grid ?? [o.head ?? [], ...(o.cells ?? [])])[r]?.[c] ?? '';
    const m = adopt(o);
    const put = (t) => {
      writes.current = writes.current
        .then(async () => {
          // A recognized table becomes the document's own with its first change.
          const own = current(m.id) ?? (await persist({ ...m, regionId: undefined }));
          const reg = await editCell(docId, own, r, c, t);
          if (reg)
            setManual((ms) =>
              ms.map((x) => (x.id === m.id ? { ...regionToObject(reg, labelOf), id: m.id } : x))
            );
        })
        .catch((e) => toast('Nicht gespeichert: ' + e.message));
    };
    if (!o.manual) setSel(m.id);
    commit(
      'Zelle ändern',
      () => put(text),
      () => put(old)
    );
  }
  return { editTable, dragLine, readTable, recognizeInRegion, writeCell };
}
