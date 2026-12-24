// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Source folder selection and Paperless import. */
import { useEffect, useState } from 'react';

import { api } from '../../api/client.js';
import { Dialog } from '../../components/kit.js';
import { errorText, t } from '../../i18n.js';
import { Icon, html } from '../../lib/html.js';
import { useApp } from '../../state/context.js';

/* Which remote folders a source connector imports from (S3 prefixes, SFTP directories). */
export const SCOPE_PLUGINS = ['amazon_s3', 'sftp_fetch'];

function SourceNode({ inst, node, scope, setScope, depth }) {
  const [open, setOpen] = useState(false);
  const [kids, setKids] = useState(null);
  const covered =
    scope.mode === 'all' ||
    scope.paths.some((p) => node.path === p || node.path.startsWith(p.replace(/\/?$/, '/')));
  const inherited = covered && scope.mode !== 'all' && !scope.paths.includes(node.path);
  const toggle = () => {
    if (inherited) return;
    if (scope.mode === 'all') {
      setScope({ mode: 'selected', paths: [] });
      return;
    }
    const on = scope.paths.includes(node.path);
    const prefix = node.path.replace(/\/?$/, '/');
    setScope({
      mode: 'selected',
      paths: on
        ? scope.paths.filter((p) => p !== node.path)
        : [...scope.paths.filter((p) => !p.startsWith(prefix)), node.path],
    });
  };
  const expand = () => {
    setOpen(!open);
    if (!kids)
      api(
        `/connectors/installations/${inst.id}/source-nodes?parentPath=${encodeURIComponent(node.path)}`
      )
        .then((r) => setKids(r.nodes))
        .catch(() => setKids([]));
  };
  return html`<div><div style=${{ display: 'flex', alignItems: 'center', gap: 'var(--dv-space-xs)', padding: 'var(--dv-space-2xs) 0', paddingLeft: depth * 16 }}>
      ${node.hasChildren ? html`<button class="icon-btn" style=${{ width: 22, height: 22 }} aria-label=${(open ? 'Zuklappen: ' : 'Aufklappen: ') + node.label} aria-expanded=${open} onClick=${expand}><${Icon} n=${open ? 'chevron-down' : 'chevron-right'} s=${14} /></button>` : html`<span style=${{ width: 22 }}></span>`}
      <label style=${{ display: 'flex', alignItems: 'center', gap: 'var(--dv-space-xs)', flex: 1 }}><input type="checkbox" checked=${covered} disabled=${inherited} onChange=${toggle} /><${Icon} n="folder" s=${14} />${node.label}</label>
      ${node.objectCount != null ? html`<span class="muted num" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>${node.objectCount}</span>` : null}</div>
    ${open ? (!kids ? html`<p class="muted" style=${{ paddingLeft: depth * 16 + 28, fontSize: 'var(--dv-font-size-xs)' }}>Wird geladen …</p>` : kids.map((k) => html`<${SourceNode} key=${k.path} inst=${inst} node=${k} scope=${scope} setScope=${setScope} depth=${depth + 1} />`)) : null}</div>`;
}

export function ConnectorSources({ inst, onClose, onSaved }) {
  const { A } = useApp();
  const [nodes, setNodes] = useState(null);
  const [scope, setScope] = useState(inst.sourceScope ?? { mode: 'all', paths: [] });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api(`/connectors/installations/${inst.id}/source-nodes`)
      .then((r) => setNodes(r.nodes))
      .catch((e) => setNodes({ error: errorText(e, t('connectors.sources.loadFailed')) }));
  }, []);
  const dirty =
    JSON.stringify(scope) !== JSON.stringify(inst.sourceScope ?? { mode: 'all', paths: [] });
  const save = async () => {
    setBusy(true);
    try {
      await api(`/connectors/installations/${inst.id}`, {
        method: 'PATCH',
        body: { sourceScope: scope },
      });
      A.toast('Quellen gespeichert.');
      onSaved();
    } catch (e) {
      A.toast('Nicht gespeichert: ' + errorText(e, e.message));
    }
    setBusy(false);
  };
  const root =
    inst.pluginId === 'amazon_s3'
      ? t('connectors.sources.rootBucket', { name: inst.displayName })
      : t('connectors.sources.rootServer');
  return html`<${Dialog} drawer title=${'Quellen: ' + inst.displayName} onClose=${onClose}>
    <div class="cs-form">
      <label style=${{ display: 'flex', alignItems: 'center', gap: 'var(--dv-space-xs)', fontWeight: 'var(--dv-font-weight-semibold)' }}><input type="checkbox" checked=${scope.mode === 'all'} onChange=${(e) => setScope(e.target.checked ? { mode: 'all', paths: [] } : { mode: 'selected', paths: [] })} />${root}</label>
      <p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>${scope.mode === 'all' ? t('connectors.sources.summaryAll') : t('connectors.sources.summarySelected', { count: scope.paths.length })} ${t('connectors.sources.subfoldersHint')}</p>
      ${
        !nodes
          ? html`<p class="muted">${t('connectors.sources.loading')}</p>`
          : nodes.error
            ? html`<p class="error-t" role="alert">${nodes.error}</p>`
            : !nodes.length
              ? html`<p class="muted">Keine Ordner gefunden.</p>`
              : nodes.map(
                  (n) =>
                    html`<${SourceNode} key=${n.path} inst=${inst} node=${n} scope=${scope} setScope=${setScope} depth=${0} />`
                )
      }
      <div style=${{ marginTop: 'var(--dv-space-sm)' }}><button class="btn primary" disabled=${busy || !dirty || (scope.mode === 'selected' && !scope.paths.length)} onClick=${save}>${busy ? 'Wird gespeichert …' : 'Speichern'}</button></div>
    </div></${Dialog}>`;
}

/* Paperless-ngx: processing options, preview and import runs. */
const PL = (k, v) => t('connectors.plugins.paperless.' + k, v);

export function PaperlessImport({ inst, onClose }) {
  const { A } = useApp();
  const [cfg, setCfg] = useState(null);
  const [preview, setPreview] = useState(null);
  const [run, setRun] = useState(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const base = `/connectors/installations/${inst.id}/paperless`;
  const loadRun = () =>
    api(`${base}/import-runs/latest`)
      .then(setRun)
      .catch(() => setRun(null));
  useEffect(() => {
    api(base)
      .then(setCfg)
      .catch((e) => setCfg({ error: e.message }));
    loadRun();
  }, []);
  const active = run?.run && (run.run.status === 'pending' || run.run.status === 'running');
  useEffect(() => {
    if (!active) return undefined;
    const h = setInterval(loadRun, 3000);
    return () => clearInterval(h);
  }, [active]);
  const act = async (key, fn) => {
    setBusy(key);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg(errorText(e, e.message));
    }
    setBusy('');
  };
  const setOpt = (patch) =>
    act('save', async () => {
      const next = { ...cfg, ...patch };
      await api(base, {
        method: 'PUT',
        body: {
          keepOcrText: next.keepOcrText,
          rerunOcr: next.rerunOcr,
          includeArchivedPdf: next.includeArchivedPdf,
        },
      });
      setCfg(next);
    });
  const test = () =>
    act('test', async () => {
      const r = await api(`${base}/test-connection`, { method: 'POST', body: { credentials: {} } });
      A.toast(PL('testSuccess', { version: r.apiVersion }));
    });
  const dry = () =>
    act('dry', async () => {
      const r = await api(`${base}/dry-run`, { method: 'POST', body: {} });
      setPreview(r.summary);
    });
  const start = () =>
    act('import', async () => {
      const r = await api(`${base}/import`, { method: 'POST', body: {} });
      setRun({ run: r.run, errors: [] });
      A.toast(PL('importStarted'));
    });
  const retry = () =>
    act('retry', async () => {
      const r = await api(`${base}/import-runs/retry-failed`, { method: 'POST', body: {} });
      setRun({ run: r.run, errors: [] });
      A.toast(PL('retryFailedStarted'));
    });
  const r = run?.run;
  const status = r ? PL('runStatus.' + r.status) : '';
  const progress = !r
    ? null
    : r.status === 'failed'
      ? r.fatalErrorKey
        ? errorText(r.fatalErrorKey, PL('runFailedGeneric'))
        : PL('runFailedGeneric')
      : r.status === 'completed' && run.errors?.length
        ? PL('runCompletedWithErrors', { processed: r.progressProcessed })
        : r.progressTotal != null
          ? PL('runProgress', { status, processed: r.progressProcessed, total: r.progressTotal })
          : PL('runProgressNoTotal', { status, processed: r.progressProcessed });
  const count = (k, n) =>
    PL(k + (PL(k + '_one') ? (n === 1 ? '_one' : '_other') : ''), { count: n });
  return html`<${Dialog} drawer title=${inst.displayName} onClose=${onClose}>
    <div class="cs-form">
      <p class="muted" style=${{ marginTop: 0 }}>${PL('setupLead')}</p>
      ${
        !cfg
          ? html`<p class="muted">Wird geladen …</p>`
          : cfg.error
            ? html`<p class="error-t" role="alert">${errorText(cfg.error, cfg.error)}</p>`
            : html`
      <div class="section-t" style=${{ marginTop: 0 }}>${PL('connectionTitle')}</div>
      <div class="srow"><div><div class="n num">${cfg.baseUrl}</div><div class="d">${cfg.hasStoredApiToken ? 'API-Token' : cfg.hasStoredUsername ? 'Benutzername und Passwort' : ''} · ${PL('storedSecret')}</div></div><button class="btn sm" disabled=${!!busy} onClick=${test}>${busy === 'test' ? PL('testing') : PL('testConnection')}</button></div>
      <div class="section-t">${PL('pipelineTitle')}</div>
      <label class="srow" style=${{ justifyContent: 'flex-start', gap: 'var(--dv-space-xs)' }}><input type="checkbox" checked=${cfg.keepOcrText} disabled=${!!busy || active} onChange=${(e) => setOpt({ keepOcrText: e.target.checked, rerunOcr: e.target.checked ? false : cfg.rerunOcr })} />${PL('keepOcr')}</label>
      <label class="srow" style=${{ justifyContent: 'flex-start', gap: 'var(--dv-space-xs)' }}><input type="checkbox" checked=${cfg.rerunOcr} disabled=${!!busy || active} onChange=${(e) => setOpt({ rerunOcr: e.target.checked, keepOcrText: e.target.checked ? false : cfg.keepOcrText })} />${PL('rerunOcr')}</label>
      <label class="srow" style=${{ justifyContent: 'flex-start', gap: 'var(--dv-space-xs)' }}><input type="checkbox" checked=${cfg.includeArchivedPdf} disabled=${!!busy || active} onChange=${(e) => setOpt({ includeArchivedPdf: e.target.checked })} />${PL('includeArchived')}</label>
      <div class="section-t">${PL('importTitle')}</div>
      <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)', flexWrap: 'wrap' }}><button class="btn" disabled=${!!busy || active} onClick=${dry}>${busy === 'dry' ? PL('dryRunBusy') : PL('dryRun')}</button><button class="btn primary" disabled=${!!busy || active} onClick=${start}>${busy === 'import' ? PL('importBusy') : PL('startImport')}</button>
        ${r && !active && run.errors?.length ? html`<button class="btn" disabled=${!!busy} onClick=${retry}>${busy === 'retry' ? PL('retryFailedBusy') : PL('retryFailedImport')}</button>` : null}</div>
      ${preview ? html`<div class="reason" style=${{ marginTop: 'var(--dv-space-xs)' }}><${Icon} n="list-checks" /><span>${[count('countDocuments', preview.documentCount), PL('countTags', { count: preview.tagCount }), PL('countCorrespondents', { count: preview.correspondentCount }), PL('countTypes', { count: preview.documentTypeCount }), PL('countPaths', { count: preview.storagePathCount }), count('countFields', preview.customFieldCount)].join(' · ')}${preview.mappingConflicts.length ? html`<br />${PL('conflicts', { count: preview.mappingConflicts.length })}: ${preview.mappingConflicts.join(', ')}` : null}</span></div>` : null}
      ${msg ? html`<p class="error-t" role="alert">${msg}</p>` : null}
      ${
        r
          ? html`<div class="section-t">${PL('runTitle')}</div>
        <p style=${{ margin: '0 0 var(--dv-space-xs)' }}>${progress}</p>
        ${r.progressTotal ? html`<div class="bar" aria-hidden="true" style=${{ display: 'block' }}><i style=${{ background: 'var(--dv-color-accent-fill)', width: Math.min(100, Math.round((r.progressProcessed / r.progressTotal) * 100)) + '%' }}></i></div>` : null}
        <p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>${r.startedAt ? 'Gestartet ' + new Date(r.startedAt).toLocaleString('de-DE') : 'Wartet auf den Start'}${r.completedAt ? ' · beendet ' + new Date(r.completedAt).toLocaleString('de-DE') : ''}</p>
        ${(run.errors || []).slice(0, 50).map((x) => html`<div key=${x.id} class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>${PL('importErrorRow', { title: x.sourceDocumentTitle || PL('importErrorUntitled', { sourceDocumentId: x.sourceDocumentId }), message: t(x.messageKey, x.messageParams) ?? x.messageDetail ?? x.messageKey, sourceDocumentId: x.sourceDocumentId })}</div>`)}`
          : null
      }`
      }
    </div></${Dialog}>`;
}
