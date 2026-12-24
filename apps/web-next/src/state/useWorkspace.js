// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* The loaded workspace and everything a person can do with it. Each action saves on the server first
 * and then shows what the server stored. */
import { useEffect, useMemo, useRef, useState } from 'react';

import * as Api from '../api/actions.js';
import { signOut } from '../api/session.js';
import {
  changeMark,
  loadDocument,
  loadLabelSetOffers,
  loadTasks,
  loadWorkspace,
  mapSchema,
  markDuplicates,
  toDraft,
} from '../api/workspace.js';
import { DELETE_GRACE_MS, deleteDocumentNow, pendingDeletes } from '../lib/deletes.js';
import { uid } from '../lib/format.js';
import { freeName } from '../lib/values.js';
import { catalogFrom, catalogRef, loadMarketplace } from '../screens/marketplace.js';
import { automationActions } from './automationActions.js';
import { isBusy, isRead, tasks } from './model.js';
import { SCHEMA_ICONS, setLabelNames, setSchemaGlobals } from './workspace.js';

const POLL_BATCH = 20;

/** Lists come without the parts that only a single document has; keep what was loaded before. */
function withDetails(doc, old) {
  if (!old) return doc;
  return {
    ...doc,
    pages: doc.pages ?? old.pages,
    suggestions: old.suggestions,
    api: { ...old.api, ...doc.api, extraction: old.api.extraction },
  };
}

export function useWorkspace(workspace, onSignedOut) {
  const [docs, setDocs] = useState(workspace.docs);
  const [schemas, setSchemas] = useState(workspace.schemas);
  const [folders, setFolders] = useState(workspace.folders);
  const [tags, setTags] = useState(workspace.tags);
  const [dupSets, setDupSets] = useState(workspace.dupSets);
  const [serverTasks, setServerTasks] = useState(workspace.serverTasks);
  const [automations, setAutomations] = useState(workspace.automations);
  const [agents, setAgents] = useState(workspace.agents);
  const [toast, setToast] = useState(null);
  const [question, setQuestion] = useState(null);
  const schemasRef = useRef(schemas);
  const draftTimers = useRef({});
  const tagsById = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);
  const syncSchemas = (list) => {
    schemasRef.current = list;
    setSchemaGlobals(list);
    setSchemas(list);
  };
  useEffect(() => {
    setLabelNames(tags.filter((t) => !t.isInbox).map((t) => t.name));
  }, [tags]);
  const showToast = (text, undo, ms) => setToast({ text, undo, ms, id: uid() });
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), toast.ms ?? 5500);
    return () => clearTimeout(t);
  }, [toast]);
  const [settings, setSettings] = useState(workspace.settings);
  const [labelSetOffers, setLabelSetOffers] = useState([]);
  const refreshTasks = async (locale = settings.locale) => setServerTasks(await loadTasks(locale));
  const refreshFolders = async () => setFolders((await Api.listFolders()).items ?? []);
  const refreshTags = async () => setTags((await Api.listTags()).items ?? []);
  /** After changes that touch many documents at once. */
  const refreshAll = async (isStale) => {
    const w = await loadWorkspace();
    if (isStale?.()) return;
    syncSchemas(
      w.schemas.map((s) => {
        const mine = schemasRef.current.find((x) => x.id === s.id);
        // An unsaved draft on screen is newer than the server's.
        return mine?.dirty ? { ...s, name: mine.name, desc: mine.desc, fields: mine.fields } : s;
      })
    );
    const leaving = new Set([...pendingDeletes].flatMap((p) => p.ids));
    setDocs((ds) => {
      const old = new Map(ds.map((d) => [d.id, d]));
      const listed = new Set(w.docs.map((d) => d.id));
      const kept = ds.filter((d) => linked.current.has(d.id) && !listed.has(d.id));
      markDuplicates(kept, w.dupSets);
      return [
        ...w.docs.filter((d) => !leaving.has(d.id)).map((d) => withDetails(d, old.get(d.id))),
        ...kept,
      ];
    });
    setFolders(w.folders);
    setTags(w.tags);
    setDupSets(w.dupSets);
    setServerTasks(w.serverTasks);
    setAutomations(w.automations);
    setAgents(w.agents);
    setSettings(w.settings);
  };
  /** Documents opened by link that the list leaves out, such as the other copies of a duplicate. */
  const linked = useRef(new Set());
  const reload = async (id) => {
    const fresh = await loadDocument(id, schemasRef.current);
    setDocs((ds) => {
      const next = ds.map((d) => (d.id === id ? fresh : d));
      markDuplicates(next, dupSets);
      return next;
    });
    return fresh;
  };
  /** Counts the start and the end of every save, so a slow refresh can tell that it is outdated. */
  const writes = useRef(0);
  const guard = async (fn) => {
    writes.current += 1;
    try {
      await fn();
      return true;
    } catch (e) {
      showToast(`Nicht gespeichert: ${e.message || 'Fehler'}`);
      return false;
    } finally {
      writes.current += 1;
    }
  };
  // Documents in analysis are refreshed in the background until they settle.
  const busyIds = docs
    .filter(isBusy)
    .map((d) => d.id)
    .join(',');
  useEffect(() => {
    if (!busyIds) return undefined;
    let turn = 0;
    const t = setInterval(() => {
      // A large import can queue thousands: ask for a few at a time, in turns.
      const ids = busyIds.split(',');
      const from = (turn * POLL_BATCH) % ids.length;
      turn += 1;
      ids.slice(from, from + POLL_BATCH).forEach((id) => reload(id).catch(() => {}));
    }, 4000);
    return () => clearInterval(t);
  }, [busyIds]);
  // An offer depends on the documents without a label and on the labels there are.
  const unlabelled = docs.filter((d) => isRead(d) && !d.labels.length).length;
  useEffect(() => {
    if (unlabelled < 3) {
      setLabelSetOffers([]);
      return undefined;
    }
    let gone = false;
    const t = setTimeout(async () => {
      const offers = await loadLabelSetOffers();
      if (!gone) setLabelSetOffers(offers);
    }, 1500);
    return () => {
      gone = true;
      clearTimeout(t);
    };
  }, [unlabelled, tags.length]);
  // Automations, agents and connectors work on the server: look for their results now and then, and
  // when the person comes back to this window.
  const seen = useRef(null);
  useEffect(() => {
    const look = async () => {
      if (document.hidden) return;
      const before = writes.current;
      const [mark] = await Promise.all([changeMark(), refreshTasks()]);
      const changed = seen.current !== null && seen.current !== mark;
      // A save that happened meanwhile is newer than what was just loaded.
      if (changed) await refreshAll(() => writes.current !== before);
      if (writes.current === before) seen.current = mark;
    };
    const quietly = () => look().catch(() => {});
    quietly();
    const t = setInterval(quietly, 30000);
    document.addEventListener('visibilitychange', quietly);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', quietly);
    };
  }, []);
  const A = {
    toast: showToast,
    /** The one question before anything is deleted: ask(title, text, run, button). */
    ask: (title, text, run, cta = 'Löschen') => setQuestion({ title, text, run, cta }),
    async signOut() {
      await signOut();
      onSignedOut();
    },
    reload,
    async saveSettings(patch) {
      return guard(async () => {
        const next = await Api.patchSettings(patch);
        setSettings(next);
        if (patch.locale) await refreshTasks(patch.locale);
        showToast('Gespeichert.');
      });
    },
    /** Remembers the view for this person. Shown at once; the server keeps it for other devices. */
    keepDocumentsView(view) {
      if (view === settings.documentsView) return undefined;
      setSettings((s) => ({ ...s, documentsView: view }));
      return guard(() => Api.patchSettings({ documentsView: view }));
    },
    async copy(text, what = 'Text') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(`${what} kopiert.`);
      } catch {
        showToast('Kopieren nicht möglich. Bitte markieren und selbst kopieren.');
      }
    },
    /** A document that was deleted on the server, for example by the answer to a question. */
    forgetDoc(id) {
      setDocs((ds) => ds.filter((d) => d.id !== id));
    },
    askDeleteDocs(ids, then) {
      const one = docs.find((d) => d.id === ids[0]);
      setQuestion({
        title: ids.length === 1 ? `„${one?.title}“ löschen?` : `${ids.length} Dokumente löschen?`,
        text: `${ids.length === 1 ? 'Das Dokument' : 'Die Dokumente'} und alle daraus gelesenen Werte werden gelöscht, auch veröffentlichte Fassungen.`,
        cta: 'Löschen',
        run: () => {
          A.deleteDocs(ids);
          then?.();
        },
      });
    },
    /** A document that a link points to but the list does not have; false when there is none. */
    async openLinked(id) {
      if ([...pendingDeletes].some((p) => p.ids.includes(id))) return false;
      const fresh = await loadDocument(id, schemasRef.current).catch(() => null);
      if (!fresh) return false;
      linked.current.add(id);
      markDuplicates([fresh], dupSets);
      setDocs((ds) => (ds.some((d) => d.id === id) ? ds : [...ds, fresh]));
      return true;
    },
    async retryMany(ids) {
      return guard(async () => {
        for (const id of ids) await Api.requeue(id);
        await Promise.all(ids.map(reload));
        showToast('Wird neu gelesen. Das läuft im Hintergrund.');
      });
    },
    async addLabelTo(ids, tag) {
      return guard(async () => {
        const todo = ids.filter((id) => !docs.find((d) => d.id === id)?.labelIds.includes(tag.id));
        for (const id of todo) await Api.addLabel(id, tag.id);
        await Promise.all(todo.map(reload));
        showToast(`Label „${tag.name}“ vergeben.`);
      });
    },
    /** First set-up: folders, labels and active schemas for one kind of household or company. */
    async setUp(starter) {
      return guard(async () => {
        const market = await loadMarketplace();
        for (const name of starter.folders)
          if (!folders.some((f) => !f.parentId && f.name === name))
            await Api.createFolder(name, null);
        await Api.adoptLabelSet(starter.labelSet);
        const labels = (await Api.listTags()).items ?? [];
        for (const [entryId, labelName] of Object.entries(starter.schemas)) {
          const entry = market.schemas.find((x) => x.id === entryId);
          const label = labels.find((t) => t.name === labelName);
          if (!entry || !label || schemas.some((s) => s.catalog?.id === entryId)) continue;
          const made = await Api.createSchema({
            name: freeName(
              entry.name,
              schemas.map((x) => x.name)
            ),
            icon: SCHEMA_ICONS.includes(entry.icon) ? entry.icon : 'file-text',
            description: entry.description,
            draft: toDraft({ ...catalogFrom(entry), assign: { labelIds: [label.id] } }),
            catalog: catalogRef(entry),
          });
          await Api.publishSchema(made.id);
        }
        await refreshAll();
        showToast('Eingerichtet. Jetzt können Sie Dokumente importieren.');
      });
    },
    async decide(docId, key, kind, value) {
      const d = docs.find((x) => x.id === docId);
      const fl = d?.fields.find((x) => x.key === key);
      if (!d || !fl) return false;
      const { apiKey } = fl;
      const lbl = {
        confirm: 'bestätigt',
        correct: 'korrigiert',
        absent: 'als nicht vorhanden markiert',
        reopen: 'wieder geöffnet',
      }[kind];
      return guard(async () => {
        if (kind === 'confirm') await Api.confirmField(docId, apiKey, fl.raw);
        else if (kind === 'correct') await Api.writeField(docId, apiKey, value, true);
        else if (kind === 'absent') await Api.writeField(docId, apiKey, '', true);
        else if (kind === 'reopen') await Api.writeField(docId, apiKey, fl.raw ?? '', false);
        await reload(docId);
        showToast(
          `Wert ${lbl}.`,
          kind === 'reopen'
            ? undefined
            : async () => {
                await guard(async () => {
                  await Api.writeField(docId, apiKey, fl.raw ?? '', fl.st === 'confirmed', fl.conf);
                  await reload(docId);
                });
              }
        );
      });
    },
    async confirmSafe(pairs) {
      return guard(async () => {
        for (const [id, key] of pairs) {
          const fl = docs.find((x) => x.id === id)?.fields.find((x) => x.key === key);
          if (fl && !fl.bad) await Api.confirmField(id, fl.apiKey, fl.raw);
        }
        await Promise.all([...new Set(pairs.map(([id]) => id))].map(reload));
        showToast(`${pairs.length} Werte gesammelt bestätigt.`);
      });
    },
    async retry(id) {
      return guard(async () => {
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
      return guard(async () => {
        const { published } = await Api.publishRows(d.schema, [id]);
        await reload(id);
        showToast(
          published.length
            ? 'Fassung veröffentlicht. Sie ist ab jetzt unveränderlich.'
            : 'Diese Fassung ist schon veröffentlicht.'
        );
      });
    },
    /** Stays filed without a schema: it leaves the inbox, so Docuvate does not ask again. */
    async fileOnly(id) {
      const d = docs.find((x) => x.id === id);
      if (!d?.inbox) return false;
      return guard(async () => {
        await Api.removeLabel(id, d.inbox);
        await reload(id);
        showToast('Abgelegt, ohne Angaben zu lesen.');
      });
    },
    async setSchema(id, sid) {
      const sc = schemas.find((x) => x.id === sid);
      const tagId = sc?.assign.labelIds[0];
      if (!tagId) {
        showToast('Dieses Schema gilt ohne Label bereits für alle Dokumente.');
        return false;
      }
      return guard(async () => {
        await Api.addLabel(id, tagId);
        await Api.requeue(id);
        await reload(id);
        showToast('Schema zugeordnet; Felder werden gesucht.');
      });
    },
    async setLabels(id, names) {
      const d = docs.find((x) => x.id === id);
      if (!d) return;
      const byName = new Map(tags.map((t) => [t.name, t.id]));
      const add = names.filter((n) => !d.labels.includes(n)),
        del = d.labels.filter((n) => !names.includes(n));
      return guard(async () => {
        for (const n of add) if (byName.has(n)) await Api.addLabel(id, byName.get(n));
        for (const n of del) if (byName.has(n)) await Api.removeLabel(id, byName.get(n));
        await reload(id);
      });
    },
    async saveFolder(id, name, parentId) {
      const n = name.trim();
      if (!n) return 'Bitte einen Namen eingeben.';
      const parent = id ? (folders.find((f) => f.id === id)?.parentId ?? null) : (parentId ?? null);
      const twin = folders.some(
        (f) =>
          f.id !== id && (f.parentId ?? null) === parent && f.name.toLowerCase() === n.toLowerCase()
      );
      if (twin) return 'Hier gibt es schon einen Ordner mit diesem Namen.';
      try {
        if (id) await Api.patchFolder(id, { name: n });
        else await Api.createFolder(n, parentId);
        await refreshFolders();
        return null;
      } catch (e) {
        return e.message;
      }
    },
    async deleteFolder(id) {
      return guard(async () => {
        await Api.deleteFolder(id);
        await refreshAll();
        showToast('Ordner gelöscht. Die Dokumente sind noch da.');
      });
    },
    async takeLabelSet(id) {
      return guard(async () => {
        const r = await Api.acceptLabelSetOffer(id);
        setLabelSetOffers((x) => x.filter((o) => o.setId !== id));
        await refreshAll();
        showToast(
          r.suggested
            ? `Label-Set geladen, Labels für ${r.suggested} Dokument${r.suggested === 1 ? '' : 'e'} vorgeschlagen.`
            : 'Label-Set geladen.'
        );
      });
    },
    async declineLabelSet(id) {
      return guard(async () => {
        await Api.dismissLabelSetOffer(id);
        setLabelSetOffers((x) => x.filter((o) => o.setId !== id));
      });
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
        setTags((ts) => ts.map((x) => (x.id === id ? t : x)));
        if (patch.name) await refreshAll();
        return t;
      } catch (e) {
        showToast('Label nicht gespeichert: ' + e.message);
        return null;
      }
    },
    async createLabel(name) {
      try {
        const t = await Api.createLabel(name);
        setTags((ts) => [...ts, t]);
        showToast(`Label „${t.name}“ angelegt.`);
        return t;
      } catch (e) {
        showToast('Label nicht angelegt: ' + e.message);
        return null;
      }
    },
    async deleteLabel(id) {
      return guard(async () => {
        await Api.deleteLabel(id);
        await refreshAll();
        showToast('Label gelöscht.');
      });
    },
    deleteDocs(ids) {
      const order = docs.map((d) => d.id);
      const removed = docs.filter((d) => ids.includes(d.id));
      if (!removed.length) return;
      const restore = (back) =>
        setDocs((ds) => [...ds, ...back].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)));
      setDocs((ds) => ds.filter((d) => !ids.includes(d.id)));
      const pending = { ids: removed.map((d) => d.id) };
      pending.timer = setTimeout(async () => {
        const results = await Promise.allSettled(pending.ids.map((id) => deleteDocumentNow(id)));
        pendingDeletes.delete(pending);
        writes.current += 1;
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
      return guard(async () => {
        await Api.moveDocuments(ids, folderId);
        await Promise.all(ids.map(reload));
        showToast(`${ids.length} ${ids.length === 1 ? 'Dokument' : 'Dokumente'} verschoben.`);
      });
    },
    async updateDoc(id, patch) {
      return guard(async () => {
        await Api.patchDocument(id, patch);
        await reload(id);
      });
    },
    async importFiles(files, folderId) {
      if (!files.length) return [];
      let ok = 0;
      const failed = [];
      for (const f of files) {
        try {
          const dto = await Api.uploadFile(f, folderId);
          ok++;
          writes.current += 1;
          setDocs((ds) => [
            {
              id: dto.id,
              title: dto.filename.replace(/\.[a-z0-9]{2,5}$/i, ''),
              file: dto.filename,
              folder: dto.folderId ?? 'all',
              schema: null,
              labels: [],
              labelIds: [],
              inbox: null,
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
      if (ok)
        showToast(
          `${ok} ${ok === 1 ? 'Datei' : 'Dateien'} importiert. Docuvate liest im Hintergrund.`
        );
      return failed;
    },
    async resolveDup(setId, action) {
      const set = dupSets.find((x) => x.setId === setId);
      if (!set) return false;
      return guard(async () => {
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
          name: freeName(
            name,
            schemasRef.current.map((x) => x.name)
          ),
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
    async deleteSchema(id) {
      clearTimeout(draftTimers.current[id]);
      return guard(async () => {
        await Api.deleteSchema(id);
        syncSchemas(schemasRef.current.filter((x) => x.id !== id));
        await refreshAll();
        showToast('Schema gelöscht. Ihre Dokumente sind noch da.');
      });
    },
    async activateSchema(id, note) {
      clearTimeout(draftTimers.current[id]);
      const sc = schemasRef.current.find((x) => x.id === id);
      return guard(async () => {
        await Api.patchSchema(id, { name: sc.name, description: sc.desc, draft: toDraft(sc) });
        const dto = await Api.publishSchema(id, note);
        syncSchemas(schemasRef.current.map((x) => (x.id === id ? mapSchema(dto, tagsById) : x)));
        await refreshAll();
        showToast(
          'Neue Version aktiviert. Passende Dokumente werden im Hintergrund neu bewertet; Bestätigungen bleiben.'
        );
      });
    },
    async activateVersion(id, version) {
      return guard(async () => {
        const dto = await Api.activateSchemaVersion(id, version);
        syncSchemas(schemasRef.current.map((x) => (x.id === id ? mapSchema(dto, tagsById) : x)));
        showToast(`Version ${version} ist aktiv.`);
      });
    },
    ...automationActions({ guard, showToast, refreshTasks, setAutomations, setAgents, reload }),
  };
  const S = {
    docs,
    schemas,
    folders,
    tags,
    dupSets,
    serverTasks,
    labelSetOffers,
    automations: automations.items,
    references: automations.references,
    agents,
    settings,
  };
  S.open = useMemo(() => tasks(S), [docs, schemas, serverTasks, labelSetOffers]);
  return { S, A, toast, setToast, question, setQuestion, reload };
}
