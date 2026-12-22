// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Session gate, app state and actions, screen switch. */
import React, { useEffect, useMemo, useRef, useState } from 'react';

import * as Api from './api/actions.js';
import { onUnauthorized } from './api/client.js';
import { getSession, signOut } from './api/session.js';
import {
  loadDocument,
  loadRemainingDocuments,
  loadWorkspace,
  mapSchema,
  markDuplicates,
  mergeDocuments,
  toDraft,
} from './api/workspace.js';
import { ImportDrawer, Palette, Sidebar } from './components/shell.js';
import { NotFound } from './components/ui.js';
import { reportError } from './error-reporting.js';
import { DELETE_GRACE_MS, deleteDocumentNow, pendingDeletes } from './lib/deletes.js';
import { uid } from './lib/format.js';
import { BASE, Icon, html } from './lib/html.js';
import { useRoute } from './lib/router.js';
import { usePersisted } from './lib/store.js';
import { Invite, ResetPassword, SignIn } from './screens/auth.js';
import { Connectors } from './screens/connectors/Connectors.js';
import { DataViews } from './screens/dataviews.js';
import { Deadlines } from './screens/deadlines.js';
import { Editor } from './screens/editor/Editor.js';
import { Inbox } from './screens/inbox.js';
import { Library } from './screens/library.js';
import { Marketplace, catalogFrom } from './screens/marketplace.js';
import { Overview } from './screens/overview.js';
import { Duplicates, LabelsScreen, Review } from './screens/review.js';
import { SchemaEditor, SchemaLibrary, SchemaWizard } from './screens/schemas.js';
import { Settings } from './screens/settings/Settings.js';
import { Ctx, openItems, useApp } from './state/context.js';
import {
  DOCS,
  FOLDERS,
  LABELS,
  SCHEMAS,
  SCHEMA_ICONS,
  applyWorkspace,
  setLabelNames,
  setSchemaGlobals,
} from './state/workspace.js';

const POLL_BATCH = 20;

export function Root() {
  const [session, setSession] = useState(undefined);
  const [ws, setWs] = useState(null);
  const [loadError, setLoadError] = useState(null);
  useEffect(() => {
    getSession()
      .then(setSession)
      .catch(() => setSession(null));
  }, []);
  useEffect(
    () =>
      onUnauthorized(() => {
        setSession(null);
        setWs(null);
      }),
    []
  );
  useEffect(() => {
    if (!session) return;
    setLoadError(null);
    loadWorkspace()
      .then((w) => {
        applyWorkspace(w);
        setWs(w);
      })
      .catch((e) => setLoadError(e.message || 'Laden fehlgeschlagen'));
  }, [session]);
  const first = useRoute()[0];
  if (first === 'reset-password') return html`<${ResetPassword} />`;
  if (first === 'invite') return html`<${Invite} />`;
  if (session === undefined) return html`<div class="boot">Docuvate wird geladen …</div>`;
  if (!session) return html`<${SignIn} onSignedIn=${setSession} />`;
  if (loadError)
    return html`<div class="boot">Arbeitsbereich konnte nicht geladen werden: ${loadError} <button class="btn sm" onClick=${() => setSession({ ...session })}>Erneut versuchen</button></div>`;
  if (!ws) return html`<div class="boot">Arbeitsbereich wird geladen …</div>`;
  return html`<${App} session=${session} workspace=${ws} onSignedOut=${() => {
    setSession(null);
    setWs(null);
  }} />`;
}

function App({ session, workspace, onSignedOut }) {
  const route = useRoute();
  const [theme, setTheme] = usePersisted('theme', 'dark');
  const [collapsed, setCollapsed] = usePersisted('collapsed', false);
  const [docs, setDocs] = useState(DOCS);
  const [schemas, setSchemas] = useState(SCHEMAS);
  const [palette, setPalette] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const schemasRef = useRef(schemas);
  const draftTimers = useRef({});
  const tagsById = useMemo(
    () => new Map(workspace.tags.map((t) => [t.id, t])),
    [workspace.tags.length]
  );
  const syncSchemas = (list) => {
    schemasRef.current = list;
    setSchemaGlobals(list);
    setSchemas(list);
  };
  const [dupSets, setDupSets] = useState(workspace.dupSets);
  // The first page is shown at once, the rest of the archive follows in the background.
  const [rest, setRest] = useState({ cursor: workspace.nextCursor, failed: false });
  const restCursor = useRef(workspace.nextCursor);
  const removedIds = useRef(new Set());
  useEffect(() => {
    if (!restCursor.current || rest.failed) return undefined;
    let cancelled = false;
    loadRemainingDocuments(
      restCursor.current,
      () => schemasRef.current,
      (page, next) => {
        restCursor.current = next;
        markDuplicates(page, dupSets);
        setDocs((ds) =>
          mergeDocuments(
            ds,
            page.filter((d) => !removedIds.current.has(d.id))
          )
        );
        if (!next) setRest({ cursor: null, failed: false });
      },
      () => cancelled
    ).catch(() => {
      if (!cancelled) setRest({ cursor: restCursor.current, failed: true });
    });
    return () => {
      cancelled = true;
    };
  }, [rest.failed]);
  const [, setFolderRev] = useState(0);
  const [toast, setToast] = useState(null);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    if (window.innerWidth < 820) setCollapsed(true);
  }, []);
  useEffect(() => {
    if (window.innerWidth < 820) setCollapsed(true);
  }, [route.join('/')]);
  const open = useMemo(() => openItems(docs), [docs]);
  const queueRef = useRef([]);
  // Decided values stay in the list (ticked off); new documents and deleted ones are followed.
  const reviewQueue = useMemo(() => {
    const byId = new Map(docs.map((d) => [d.id, d]));
    const has = (it) => byId.get(it.docId)?.fields.some((x) => x.key === it.key);
    const q = queueRef.current.filter(has);
    const queued = new Set(q.map((x) => x.id));
    for (const d of docs)
      for (const fl of d.fields)
        if (
          !d.dupOf &&
          ((fl.st === 'missing' && !fl.notPresent) || (fl.st === 'extracted' && fl.conf < 0.85)) &&
          !queued.has(d.id + ':' + fl.key)
        )
          q.push({ id: d.id + ':' + fl.key, docId: d.id, key: fl.key });
    queueRef.current = q;
    return q;
  }, [docs]);
  const jobs = useMemo(
    () =>
      docs
        .filter((d) => ['uploaded', 'queued', 'processing', 'failed'].includes(d.state))
        .slice(0, 8)
        .map((d) => ({
          id: d.id,
          title:
            d.state === 'failed'
              ? `${d.title}: Analyse fehlgeschlagen`
              : `${d.title} wird analysiert`,
          when: d.state === 'failed' ? d.note || '' : 'läuft',
          state: d.state === 'failed' ? 'failed' : undefined,
        })),
    [docs]
  );
  const showToast = (text, undo, ms) => {
    setToast({ text, undo, ms, id: uid() });
  };
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.ms ?? 4500);
    return () => clearTimeout(t);
  }, [toast]);
  const refreshTags = async () => {
    const r = await Api.listTags();
    workspace.tags = r.items ?? [];
    setLabelNames(workspace.tags.filter((t) => !t.isInbox).map((t) => t.name));
    setFolderRev((n) => n + 1);
  };
  const reload = async (id) => {
    const fresh = await loadDocument(id, schemas);
    setDocs((ds) => ds.map((d) => (d.id === id ? fresh : d)));
    return fresh;
  };
  const guard = async (fn) => {
    try {
      await fn();
    } catch (e) {
      showToast(`Nicht gespeichert: ${e.message || 'Fehler'}`);
    }
  };
  // Documents in analysis are refreshed in the background until they settle.
  const busyIds = docs
    .filter((d) => ['uploaded', 'queued', 'processing'].includes(d.state))
    .map((d) => d.id)
    .join(',');
  useEffect(() => {
    if (!busyIds) return undefined;
    // A large import can queue thousands: ask for a few at a time, in turns.
    const ids = busyIds.split(',');
    let at = 0;
    const t = setInterval(() => {
      const turn = ids.length > POLL_BATCH ? [...ids, ...ids].slice(at, at + POLL_BATCH) : ids;
      at = (at + POLL_BATCH) % ids.length;
      turn.forEach((id) => reload(id).catch(() => {}));
    }, 4000);
    return () => clearInterval(t);
  }, [busyIds]);
  const A = {
    resumeLoading: () => setRest((r) => ({ ...r, failed: false })),
    async openDocument(id) {
      const d = await loadDocument(id, schemasRef.current);
      markDuplicates([d], dupSets);
      setDocs((ds) => mergeDocuments(ds, [d]));
    },
    setTheme,
    setCollapsed,
    setPalette,
    setImportOpen,
    toast: showToast,
    async signOut() {
      await signOut();
      onSignedOut();
    },
    reload,
    async decide(docId, key, kind, value) {
      const d = docs.find((x) => x.id === docId);
      const fl = d?.fields.find((x) => x.key === key);
      if (!d || !fl) return;
      const apiKey = fl.apiKey || key;
      const lbl = {
        confirm: 'bestätigt',
        correct: 'korrigiert',
        reject: 'verworfen',
        absent: 'als nicht vorhanden markiert',
        reopen: 'wieder geöffnet',
      }[kind];
      await guard(async () => {
        if (kind === 'confirm') await Api.confirmField(docId, apiKey, fl.raw ?? fl.value);
        else if (kind === 'correct') await Api.writeField(d, apiKey, value, true);
        else if (kind === 'absent') await Api.writeField(d, apiKey, '', true);
        else if (kind === 'reject') await Api.writeField(d, apiKey, '', false);
        else if (kind === 'reopen') await Api.writeField(d, apiKey, fl.raw ?? '', false);
        await reload(docId);
        showToast(
          `Wert ${lbl}.`,
          kind === 'reopen'
            ? undefined
            : async () => {
                await guard(async () => {
                  await Api.writeField(d, apiKey, fl.raw ?? '', fl.st === 'confirmed');
                  await reload(docId);
                });
              }
        );
      });
    },
    async confirmSafe(pairs) {
      await guard(async () => {
        for (const [id, key] of pairs) {
          const fl = docs.find((x) => x.id === id)?.fields.find((x) => x.key === key);
          if (fl) await Api.confirmField(id, fl.apiKey || key, fl.raw ?? fl.value);
        }
        await Promise.all([...new Set(pairs.map(([id]) => id))].map(reload));
        showToast(`${pairs.length} Werte gesammelt bestätigt.`);
      });
    },
    async retry(id) {
      await guard(async () => {
        await Api.requeue(id);
        await reload(id);
        showToast('Analyse neu gestartet. Sie läuft im Hintergrund.');
      });
    },
    async publish(id) {
      const d = docs.find((x) => x.id === id);
      if (!d?.schema) {
        showToast('Ohne Schema gibt es keine Daten zum Veröffentlichen.');
        return;
      }
      await guard(async () => {
        await Api.publishRows(d.schema, [id]);
        await reload(id);
        showToast('Revision veröffentlicht. Sie ist ab jetzt unveränderlich.');
      });
    },
    async setSchema(id, sid) {
      const sc = schemas.find((x) => x.id === sid);
      const tagId = sc?.assign.labelIds[0];
      if (!tagId) {
        showToast('Dieses Schema gilt ohne Label bereits für alle Dokumente.');
        return;
      }
      await guard(async () => {
        await Api.addLabel(id, tagId);
        await Api.requeue(id);
        await reload(id);
        showToast('Schema zugeordnet; Felder werden gesucht.');
      });
    },
    async setLabels(id, names) {
      const d = docs.find((x) => x.id === id);
      if (!d) return;
      const byName = new Map(workspace.tags.map((t) => [t.name, t.id]));
      const add = names.filter((n) => !d.labels.includes(n)),
        del = d.labels.filter((n) => !names.includes(n));
      await guard(async () => {
        for (const n of add) if (byName.has(n)) await Api.addLabel(id, byName.get(n));
        for (const n of del) if (byName.has(n)) await Api.removeLabel(id, byName.get(n));
        await reload(id);
      });
    },
    async createFolder(name, parentId) {
      try {
        const f = await Api.createFolder(name, parentId);
        const node = { id: f.id, name: f.name, icon: 'folder' };
        const parent = parentId && FOLDERS.find((x) => x.id === parentId);
        if (parent) parent.children = [...(parent.children || []), node];
        else FOLDERS.push(node);
        setFolderRev((r) => r + 1);
        showToast(`Ordner „${f.name}“ angelegt.`);
        return f.id;
      } catch (e) {
        showToast(`Ordner nicht angelegt: ${e.message}`);
        return null;
      }
    },
    async adoptLabelSet(id, names) {
      try {
        const r = await Api.adoptLabelSet(id, names);
        await refreshTags();
        showToast(
          [
            r.created && `${r.created} Label${r.created === 1 ? '' : 's'} angelegt`,
            r.updated && `${r.updated} ergänzt`,
          ]
            .filter(Boolean)
            .join(', ') + '. Erste Vorschläge kommen im Hintergrund.'
        );
        return r;
      } catch (e) {
        showToast('Nicht übernommen: ' + e.message);
        return null;
      }
    },
    async updateLabel(id, patch) {
      try {
        const t = await Api.patchLabel(id, patch);
        workspace.tags = workspace.tags.map((x) => (x.id === id ? t : x));
        setFolderRev((r) => r + 1);
        return t;
      } catch (e) {
        showToast('Label nicht gespeichert: ' + e.message);
        return null;
      }
    },
    async createLabel(name) {
      try {
        const t = await Api.createLabel(name);
        workspace.tags.push(t);
        LABELS.push(t.name);
        setFolderRev((r) => r + 1);
        showToast(`Label „${t.name}“ angelegt.`);
      } catch (e) {
        showToast('Label nicht angelegt: ' + e.message);
      }
    },
    deleteDocs(ids) {
      // Documents loaded in the meantime are older than the ones known here and stay behind them.
      const order = new Map(docs.map((d, i) => [d.id, i]));
      const rank = (d) => order.get(d.id) ?? order.size;
      const removed = docs.filter((d) => ids.includes(d.id));
      if (!removed.length) return;
      const restore = (back) =>
        setDocs((ds) => [...ds, ...back].sort((a, b) => rank(a) - rank(b)));
      ids.forEach((id) => removedIds.current.add(id));
      setDocs((ds) => ds.filter((d) => !ids.includes(d.id)));
      const pending = { ids: removed.map((d) => d.id) };
      pending.timer = setTimeout(async () => {
        pendingDeletes.delete(pending);
        const results = await Promise.allSettled(pending.ids.map((id) => deleteDocumentNow(id)));
        const failed = removed.filter((_, i) => results[i].status === 'rejected');
        if (failed.length) {
          restore(failed);
          showToast(
            `${failed.length === 1 ? `„${failed[0].title}“ wurde` : `${failed.length} Dokumente wurden`} nicht gelöscht. Bitte erneut versuchen.`
          );
        }
      }, DELETE_GRACE_MS);
      pendingDeletes.add(pending);
      showToast(
        removed.length === 1
          ? `„${removed[0].title}“ gelöscht.`
          : `${removed.length} Dokumente gelöscht.`,
        () => {
          clearTimeout(pending.timer);
          pendingDeletes.delete(pending);
          restore(removed);
        },
        DELETE_GRACE_MS - 500
      );
    },
    async moveDocs(ids, folderId) {
      await guard(async () => {
        await Api.moveDocuments(ids, folderId);
        await Promise.all(ids.map(reload));
        showToast(`${ids.length} verschoben.`);
      });
    },
    async updateDoc(id, patch) {
      await guard(async () => {
        await Api.patchDocument(id, patch);
        await reload(id);
      });
    },
    async importFiles(files, folderId) {
      if (!files.length) return;
      let ok = 0;
      const failed = [];
      for (const f of files) {
        try {
          const dto = await Api.uploadFile(f, folderId);
          ok++;
          setDocs((ds) => [
            {
              id: dto.id,
              title: dto.title || dto.filename,
              file: dto.filename,
              folder: dto.folderId ?? 'all',
              schema: null,
              labels: [],
              state: 'queued',
              date: (dto.createdAt || '').slice(0, 10),
              pages: null,
              size: '',
              from: '—',
              fields: [],
              mime: dto.mimeType,
              api: dto,
            },
            ...ds,
          ]);
        } catch (e) {
          failed.push(`${f.name}: ${e.message}`);
        }
      }
      showToast(
        failed.length
          ? `${ok} importiert, ${failed.length} abgelehnt – ${failed[0]}`
          : `${ok} ${ok === 1 ? 'Datei' : 'Dateien'} importiert. Die Analyse läuft im Hintergrund.`
      );
    },
    async resolveDup(setId, action) {
      const set = dupSets.find((x) => x.setId === setId);
      if (!set) return;
      await guard(async () => {
        await Api.decideDuplicateSet(setId, action);
        const rest = dupSets.filter((x) => x.setId !== setId);
        setDupSets(rest);
        const ids = set.documents.map((m) => m.documentId);
        const fresh = await Promise.all(
          ids.map((id) => loadDocument(id, schemas).catch(() => null))
        );
        setDocs((ds) => {
          const next = ds.map((d) => fresh.find((f) => f && f.id === d.id) || d);
          markDuplicates(next, rest);
          return [...next];
        });
        showToast(
          action === 'archive'
            ? 'Ältere Exemplare archiviert.'
            : 'Als eigenständige Dokumente behalten.'
        );
      });
    },
    async newSchema(name, icon = 'file-text', from, catalog) {
      try {
        const dto = await Api.createSchema({
          name,
          icon: SCHEMA_ICONS.includes(icon) ? icon : 'file-text',
          description: from?.desc ?? '',
          draft: from ? toDraft(from) : { fields: [], labelIds: [] },
          ...(catalog ? { catalog } : {}),
        });
        syncSchemas([...schemasRef.current, mapSchema(dto, tagsById)]);
        return dto.id;
      } catch (e) {
        showToast('Schema nicht angelegt: ' + e.message);
        return null;
      }
    },
    updateSchema(id, patch) {
      const next = schemasRef.current.map((x) => (x.id === id ? { ...x, ...patch } : x));
      syncSchemas(next);
      clearTimeout(draftTimers.current[id]);
      draftTimers.current[id] = setTimeout(async () => {
        const sc = schemasRef.current.find((x) => x.id === id);
        if (!sc) return;
        try {
          const dto = await Api.patchSchema(id, {
            name: sc.name,
            description: sc.desc,
            icon: SCHEMA_ICONS.includes(sc.icon) ? sc.icon : undefined,
            draft: toDraft(sc),
          });
          const fresh = mapSchema(dto, tagsById);
          syncSchemas(
            schemasRef.current.map((x) => (x.id === id ? { ...fresh, fields: x.fields } : x))
          );
        } catch (e) {
          showToast('Entwurf nicht gespeichert: ' + e.message);
        }
      }, 600);
    },
    async applyCatalogUpdate(id, entry) {
      clearTimeout(draftTimers.current[id]);
      const sc = schemasRef.current.find((x) => x.id === id);
      if (!sc) return;
      const have = new Set(sc.fields.map((f) => f.key));
      const fields = [...sc.fields, ...catalogFrom(entry).fields.filter((f) => !have.has(f.key))];
      try {
        const dto = await Api.patchSchema(id, {
          name: sc.name,
          description: sc.desc,
          draft: toDraft({ ...sc, fields }),
          catalogVersion: entry.version,
        });
        syncSchemas(
          schemasRef.current.map((x) =>
            x.id === id ? { ...mapSchema(dto, tagsById), dirty: true } : x
          )
        );
        showToast(
          `Auf Version ${entry.version} aktualisiert. Prüfen Sie die neuen Felder und aktivieren Sie dann die nächste Schema-Version.`
        );
      } catch (e) {
        showToast('Nicht aktualisiert: ' + e.message);
      }
    },
    async activateSchema(id, note) {
      clearTimeout(draftTimers.current[id]);
      const sc = schemasRef.current.find((x) => x.id === id);
      await guard(async () => {
        await Api.patchSchema(id, { name: sc.name, description: sc.desc, draft: toDraft(sc) });
        const dto = await Api.publishSchema(id, note);
        syncSchemas(schemasRef.current.map((x) => (x.id === id ? mapSchema(dto, tagsById) : x)));
        showToast(
          'Neue Version aktiviert. Passende Dokumente werden im Hintergrund neu bewertet; Bestätigungen bleiben.'
        );
      });
    },
    async activateVersion(id, version) {
      await guard(async () => {
        const dto = await Api.activateSchemaVersion(id, version);
        syncSchemas(schemasRef.current.map((x) => (x.id === id ? mapSchema(dto, tagsById) : x)));
        showToast(`Version ${version} ist aktiv.`);
      });
    },
  };
  const user = session.user;
  const S = {
    theme,
    collapsed,
    docs,
    schemas,
    open,
    reviewQueue,
    jobs,
    user,
    dupSets,
    stats: workspace.stats,
    loading: rest.cursor
      ? { loaded: docs.length, total: workspace.total, failed: rest.failed }
      : null,
    tags: workspace.tags,
  };
  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
      } else if (e.key === 'Escape') {
        setPalette(false);
        setImportOpen(false);
      } else if (
        !e.target.closest('input,textarea,select') &&
        !e.metaKey &&
        !e.ctrlKey &&
        route[0] !== 'doc' &&
        route[0] !== 'review'
      ) {
        if (e.key === '[') setCollapsed((c) => !c);
        if (e.key.toLowerCase() === 'i') setImportOpen(true);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [route]);
  const [r0, r1, r2] = route;
  let screen;
  if (r0 === 'doc' && docs.find((d) => d.id === r1))
    screen = html`<${Editor} key=${r1} docId=${r1} focusKey=${r2} />`;
  else if (r0 === 'inbox') screen = html`<${Inbox} sub=${r1} />`;
  else if (r0 === 'documents') screen = html`<${Library} sub=${r1} />`;
  else if (r0 === 'review') screen = html`<${Review} sub=${r1} />`;
  else if (r0 === 'duplicates') screen = html`<${Duplicates} />`;
  else if (r0 === 'deadlines') screen = html`<${Deadlines} />`;
  else if (r0 === 'data') screen = html`<${DataViews} key=${r1} sub=${r1} />`;
  else if (r0 === 'schemas' && r1 === 'wizard') screen = html`<${SchemaWizard} />`;
  else if (r0 === 'schemas' && r1 === 'gallery')
    screen = html`<${Marketplace} key="m-s" tab="schemas" />`;
  else if (r0 === 'marketplace')
    screen = html`<${Marketplace} key=${'m-' + (r1 || 'schemas')} tab=${r1 === 'labels' ? 'labels' : 'schemas'} />`;
  else if (r0 === 'schemas') screen = html`<${SchemaLibrary} sub=${r1} />`;
  else if (r0 === 'schema') screen = html`<${SchemaEditor} key=${r1} id=${r1} sub=${r2} />`;
  else if (r0 === 'labels') screen = html`<${LabelsScreen} />`;
  else if (r0 === 'connectors') screen = html`<${Connectors} />`;
  else if (r0 === 'settings') screen = html`<${Settings} sub=${r1} />`;
  else if (r0 === 'admin') screen = html`<${Settings} sub=${r1} area="admin" />`;
  else if (r0 === 'overview') screen = html`<${Overview} />`;
  else if (r0 === 'doc') screen = html`<${DocumentGate} key=${r1} id=${r1} />`;
  else screen = html`<${NotFound} />`;
  return html`<${Ctx.Provider} value=${{ S, A, route }}><div class="app"><${Sidebar} /><main class="main">${screen}</main></div>
    ${palette && html`<${Palette} />`}${importOpen && html`<${ImportDrawer} />`}
    ${
      toast &&
      html`<div class="toast" role="status"><span>${toast.text}</span>${
        toast.undo
          ? html`<button class="btn sm" onClick=${() => {
              toast.undo();
              setToast(null);
            }}>Rückgängig</button>`
          : null
      }<button class="icon-btn" aria-label="Schließen" onClick=${() => setToast(null)}><${Icon} n="x" s=${14} /></button></div>`
    }
  </${Ctx.Provider}>`;
}

/* A link can point to a document that is not loaded yet: fetch it before calling it missing. */
function DocumentGate({ id }) {
  const { A } = useApp();
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    A.openDocument(id).catch(() => setMissing(true));
  }, [id]);
  if (!missing) return html`<div class="boot">Dokument wird geladen …</div>`;
  return html`<${NotFound} crumbs=${[{ t: 'Dokumente', href: BASE + 'documents' }, { t: 'Nicht gefunden' }]} title="Dokument nicht gefunden" text="Es wurde gelöscht oder gehört zu einem anderen Arbeitsbereich." back="documents" backLabel="Zu den Dokumenten" />`;
}

/* A render error must not leave a blank page: report it, keep the user's place, offer a reload. */
export class CrashBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    reportError(error);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return html`<div class="empty" style=${{ marginTop: '18vh' }}><h3>Hier ist etwas schiefgelaufen</h3><p>Der Fehler wurde gemeldet. Ihre gespeicherten Daten sind nicht betroffen.</p><div style=${{ display: 'flex', gap: 8, justifyContent: 'center' }}><button class="btn primary" onClick=${() => location.reload()}>Neu laden</button><a class="btn" href=${BASE}>Zur Startseite</a></div></div>`;
  }
}
