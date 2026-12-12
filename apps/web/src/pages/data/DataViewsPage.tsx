// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  DataViewCellDto,
  DataViewDto,
  DataViewLayer,
  DataViewRowDto,
  ExtractionSchemaDto,
} from '@docuvate/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileText, GitCompare, Lock, Upload, X } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';

import { useToastNotify } from '../../components/save/ToastProvider';
import { Button } from '../../components/ui/Button';
import { IconButton } from '../../components/ui/IconButton';
import { MascotEmptyState } from '../../components/ui/MascotEmptyState';
import { Switch } from '../../components/ui/Switch';
import {
  getSchemaDataView,
  listExtractionSchemas,
  listSchemaDataRevisions,
  publishSchemaData,
} from '../../lib/api';
import { formatUserFacingError } from '../../lib/apiErrors';
import { formatCustomerDate } from '../../lib/formatCustomerDate';
import { routes } from '../../lib/routes';
import { SCHEMA_ICONS } from '../schemas/schemaIcons';
import { currencyTotals, dataViewCsv } from './dataViewFormat';

const LOW_CONFIDENCE = 0.85;

function cellOf(row: DataViewRowDto, key: string): DataViewCellDto | undefined {
  return Object.hasOwn(row.values, key) ? row.values[key] : undefined;
}

function Cell({ cell, numeric }: { cell: DataViewCellDto | undefined; numeric: boolean }) {
  const { t } = useTranslation();
  if (!cell) {
    return (
      <td className={`data-cell data-cell--missing${numeric ? ' data-cell--num' : ''}`}>
        {t('dataViews.missing')}
      </td>
    );
  }
  const uncertain = !cell.confirmed && cell.confidence !== null && cell.confidence < LOW_CONFIDENCE;
  const state = cell.confirmed ? 'confirmed' : uncertain ? 'uncertain' : 'extracted';
  return (
    <td
      className={`data-cell${numeric ? ' data-cell--num' : ''}`}
      data-state={state}
      title={t(`dataViews.state.${state}`)}
    >
      <span className="data-dot" aria-hidden />
      {cell.text}
    </td>
  );
}

function RevisionPanel({
  schemaId,
  row,
  columns,
  onClose,
}: {
  schemaId: string;
  row: DataViewRowDto;
  columns: DataViewDto['columns'];
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const revisions = useQuery({
    queryKey: ['data-revisions', schemaId, row.documentId, row.publishedRevision],
    queryFn: () => listSchemaDataRevisions(schemaId, row.documentId),
  });
  const newest = revisions.data?.at(0);
  const previous = revisions.data?.at(1);
  return (
    <aside className="data-revisions" aria-label={t('dataViews.revisions')}>
      <div className="data-revisions-head">
        <b>{row.title}</b>
        <IconButton type="button" size="sm" icon={X} label={t('common.close')} onClick={onClose} />
      </div>
      <p className="muted data-revisions-lead">{t('dataViews.revisionsLead')}</p>
      {revisions.isPending ? <p className="muted">{t('common.loading')}</p> : null}
      {revisions.data?.length === 0 ? (
        <p className="muted">{t('dataViews.neverPublished')}</p>
      ) : null}
      <ul className="data-revision-list">
        {(revisions.data ?? []).map((revision) => (
          <li key={revision.revision}>
            <Lock size={14} strokeWidth={1.9} aria-hidden />
            <span>
              <b>{t('dataViews.revisionLabel', { revision: revision.revision })}</b>
              <span className="muted">
                {formatCustomerDate(revision.publishedAt, i18n.language)} ·{' '}
                {t('dataViews.schemaVersion', { version: revision.schemaVersion })}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {newest && previous ? (
        <>
          <p className="data-revisions-title">
            {t('dataViews.diffTitle', { from: previous.revision, to: newest.revision })}
          </p>
          <table className="data-diff">
            <tbody>
              {columns.map((column) => {
                const before = Object.hasOwn(previous.values, column.key)
                  ? previous.values[column.key].text
                  : '';
                const after = Object.hasOwn(newest.values, column.key)
                  ? newest.values[column.key].text
                  : '';
                return (
                  <tr key={column.key}>
                    <th scope="row">{column.label}</th>
                    {before === after ? (
                      <td colSpan={2} className="muted">
                        {t('dataViews.unchanged')}
                      </td>
                    ) : (
                      <>
                        <td className="data-diff-del">{before || '–'}</td>
                        <td className="data-diff-add">{after || '–'}</td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      ) : null}
    </aside>
  );
}

function SchemaPane({
  schemas,
  activeId,
}: {
  schemas: readonly ExtractionSchemaDto[];
  activeId: string | undefined;
}) {
  const { t } = useTranslation();
  return (
    <nav className="data-schemas" aria-label={t('dataViews.schemasAria')}>
      {schemas.map((schema) => {
        const Icon = SCHEMA_ICONS[schema.icon];
        return (
          <Link
            key={schema.id}
            to={routes.dataView(schema.id)}
            className="data-schema-link"
            aria-current={schema.id === activeId ? 'page' : undefined}
          >
            <Icon size={15} strokeWidth={1.9} aria-hidden />
            <span>{schema.name}</span>
            <span className="data-schema-count">{schema.documentCount}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Structured data per schema: current values, published revisions, totals per currency. */
export function DataViewsPage() {
  const { t, i18n } = useTranslation();
  const { schemaId } = useParams();
  const queryClient = useQueryClient();
  const { pushSuccess, pushError } = useToastNotify();
  const [layer, setLayer] = useState<DataViewLayer>('current');
  const [onlyConfirmed, setOnlyConfirmed] = useState(false);
  const [groupKey, setGroupKey] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [revisionRow, setRevisionRow] = useState<DataViewRowDto | null>(null);
  const [publishing, setPublishing] = useState(false);

  const schemas = useQuery({ queryKey: ['extraction-schemas'], queryFn: listExtractionSchemas });
  const active = useMemo(
    () => (schemas.data ?? []).filter((s) => s.activeVersion !== null),
    [schemas.data]
  );
  const currentId = schemaId ?? active.at(0)?.id;
  const view = useQuery({
    queryKey: ['data-view', currentId, layer],
    queryFn: () => getSchemaDataView(currentId ?? '', layer),
    enabled: currentId !== undefined,
  });

  const rows = useMemo(() => {
    const all = view.data?.rows ?? [];
    if (!onlyConfirmed || !view.data) return all;
    const columns = view.data.columns;
    return all.filter((row) => columns.every((c) => cellOf(row, c.key)?.confirmed === true));
  }, [onlyConfirmed, view.data]);

  const groups = useMemo(() => {
    const none: { label: string | null; rows: DataViewRowDto[] }[] = [{ label: null, rows }];
    if (!groupKey) return none;
    const map = new Map<string, DataViewRowDto[]>();
    for (const row of rows) {
      const label = cellOf(row, groupKey)?.text ?? t('dataViews.missing');
      map.set(label, [...(map.get(label) ?? []), row]);
    }
    return [...map.entries()].map(([label, list]) => ({ label, rows: list }));
  }, [groupKey, rows, t]);

  if (schemas.isPending) {
    return (
      <div className="page" data-ux="page">
        <p className="muted">{t('common.loading')}</p>
      </div>
    );
  }
  if (active.length === 0) {
    return (
      <div className="page data-empty-page" data-ux="page" data-testid="data-views-page">
        <h1 className="page-title" data-ux="page-title">
          {t('dataViews.title')}
        </h1>
        <MascotEmptyState
          title={t('dataViews.noSchemaTitle')}
          description={t('dataViews.noSchemaLead')}
        />
        <p>
          <Link to={routes.schemas}>{t('dataViews.toSchemas')}</Link>
        </p>
      </div>
    );
  }

  const data = view.data;
  const currencyColumns = data?.columns.filter((c) => c.fieldType === 'currency') ?? [];
  const groupable = data?.columns.filter((c) => c.fieldType === 'text') ?? [];
  const selectable = layer === 'current';
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.documentId));

  const publish = async () => {
    if (!currentId || selected.size === 0) return;
    setPublishing(true);
    try {
      const result = await publishSchemaData(currentId, [...selected]);
      setSelected(new Set());
      await queryClient.invalidateQueries({ queryKey: ['data-view', currentId] });
      pushSuccess(
        t('dataViews.publishedToast', {
          count: result.published.length,
          unchanged: result.unchanged.length,
        })
      );
    } catch (err) {
      pushError(formatUserFacingError(err, 'dataViews.publishFailed'));
    } finally {
      setPublishing(false);
    }
  };

  const exportCsv = () => {
    if (!data) return;
    const blob = new Blob([dataViewCsv(data, rows)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${data.schemaName}-${layer}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page data-page" data-ux="page" data-testid="data-views-page">
      <SchemaPane schemas={active} activeId={currentId} />
      <div className="data-main">
        <header className="data-cmdbar">
          <h1 className="data-title" data-ux="page-title">
            {data?.schemaName ?? t('dataViews.title')}
          </h1>
          <div
            className="segmented-control data-layer"
            role="group"
            aria-label={t('dataViews.layer')}
          >
            {(['current', 'published'] as const).map((value) => (
              <button
                key={value}
                type="button"
                className={`segmented-control__option${layer === value ? ' segmented-control__option--selected' : ''}`}
                aria-pressed={layer === value}
                onClick={() => {
                  setLayer(value);
                  setSelected(new Set());
                }}
              >
                {t(`dataViews.layer_${value}`)}
              </button>
            ))}
          </div>
          <Switch
            label={t('dataViews.onlyConfirmed')}
            checked={onlyConfirmed}
            onCheckedChange={setOnlyConfirmed}
          />
          {groupable.length > 0 ? (
            <select
              className="input data-group"
              aria-label={t('dataViews.groupBy')}
              value={groupKey}
              onChange={(event) => {
                setGroupKey(event.target.value);
              }}
            >
              <option value="">{t('dataViews.noGrouping')}</option>
              {groupable.map((c) => (
                <option key={c.key} value={c.key}>
                  {t('dataViews.groupByField', { field: c.label })}
                </option>
              ))}
            </select>
          ) : null}
          <span className="data-cmdbar-end">
            {data ? (
              <span className="muted data-schema-version">
                {t('dataViews.schemaVersion', { version: data.schemaVersion })}
              </span>
            ) : null}
            {selectable ? (
              <Button
                type="button"
                size="sm"
                disabled={selected.size === 0 || publishing}
                loading={publishing}
                onClick={() => void publish()}
              >
                <Upload size={14} strokeWidth={2} aria-hidden />
                {t('dataViews.publish', { count: selected.size })}
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={!data}
              onClick={exportCsv}
            >
              <Download size={14} strokeWidth={2} aria-hidden />
              {t('dataViews.export')}
            </Button>
          </span>
        </header>

        <div className="data-body">
          {view.isError ? (
            <p className="error" role="alert">
              {formatUserFacingError(view.error, 'dataViews.loadFailed')}
            </p>
          ) : null}
          {view.isPending ? <p className="muted data-pad">{t('common.loading')}</p> : null}
          {data && rows.length === 0 ? (
            <div className="data-pad">
              <MascotEmptyState
                title={
                  layer === 'published'
                    ? t('dataViews.emptyPublished')
                    : t('dataViews.emptyCurrent')
                }
                description={
                  layer === 'published'
                    ? t('dataViews.emptyPublishedLead')
                    : t('dataViews.emptyCurrentLead')
                }
              />
            </div>
          ) : null}
          {data && rows.length > 0 ? (
            <table className="data-grid">
              <thead>
                <tr>
                  {selectable ? (
                    <th className="data-check">
                      <input
                        type="checkbox"
                        aria-label={t('dataViews.selectAll')}
                        checked={allSelected}
                        onChange={() => {
                          setSelected(
                            allSelected ? new Set() : new Set(rows.map((r) => r.documentId))
                          );
                        }}
                      />
                    </th>
                  ) : null}
                  <th>{t('dataViews.source')}</th>
                  {data.columns.map((c) => (
                    <th
                      key={c.key}
                      className={c.fieldType === 'currency' ? 'data-cell--num' : undefined}
                    >
                      {c.label}
                      {c.required ? <span className="schema-required"> *</span> : null}
                    </th>
                  ))}
                  <th>{t('dataViews.status')}</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((group) => (
                  <Fragment key={group.label ?? 'all'}>
                    {group.label !== null ? (
                      <tr className="data-group-row">
                        <td colSpan={data.columns.length + (selectable ? 3 : 2)}>
                          {group.label} <span className="muted">{group.rows.length}</span>
                        </td>
                      </tr>
                    ) : null}
                    {group.rows.map((row) => (
                      <tr
                        key={row.documentId}
                        aria-selected={selected.has(row.documentId) || undefined}
                      >
                        {selectable ? (
                          <td className="data-check">
                            <input
                              type="checkbox"
                              aria-label={t('dataViews.selectRow', { title: row.title })}
                              checked={selected.has(row.documentId)}
                              onChange={() => {
                                const next = new Set(selected);
                                if (next.has(row.documentId)) next.delete(row.documentId);
                                else next.add(row.documentId);
                                setSelected(next);
                              }}
                            />
                          </td>
                        ) : null}
                        <td className="data-source">
                          <Link to={routes.reviewDocument(row.documentId)}>
                            <FileText size={13} strokeWidth={1.9} aria-hidden />
                            {row.title}
                          </Link>
                        </td>
                        {data.columns.map((c) => (
                          <Cell
                            key={c.key}
                            cell={cellOf(row, c.key)}
                            numeric={c.fieldType === 'currency'}
                          />
                        ))}
                        <td>
                          <button
                            type="button"
                            className="data-status"
                            data-tone={
                              row.publishedRevision === null
                                ? 'none'
                                : row.changedSincePublished
                                  ? 'changed'
                                  : 'published'
                            }
                            onClick={() => {
                              setRevisionRow(row);
                            }}
                          >
                            <GitCompare size={13} strokeWidth={1.9} aria-hidden />
                            {row.publishedRevision === null
                              ? t('dataViews.notPublished')
                              : row.changedSincePublished
                                ? t('dataViews.changedSince', { revision: row.publishedRevision })
                                : t('dataViews.revisionLabel', { revision: row.publishedRevision })}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {currencyColumns.length > 0 ? (
                      <tr className="data-total-row">
                        {selectable ? <td /> : null}
                        <td>
                          {group.label !== null
                            ? t('dataViews.totalFor', { group: group.label })
                            : t('dataViews.total')}
                        </td>
                        {data.columns.map((c) => {
                          if (c.fieldType !== 'currency') return <td key={c.key} />;
                          const { totals, uncounted } = currencyTotals(group.rows, c.key);
                          const text = [...totals.entries()]
                            .map(([code, sum]) =>
                              new Intl.NumberFormat(i18n.language, {
                                style: 'currency',
                                currency: code,
                              }).format(sum)
                            )
                            .join(' · ');
                          return (
                            <td
                              key={c.key}
                              className="data-cell--num"
                              title={
                                uncounted > 0
                                  ? t('dataViews.uncounted', { count: uncounted })
                                  : undefined
                              }
                            >
                              {text || '–'}
                              {uncounted > 0 ? <span className="muted"> *</span> : null}
                            </td>
                          );
                        })}
                        <td />
                      </tr>
                    ) : null}
                  </Fragment>
                ))}
              </tbody>
            </table>
          ) : null}
          {data ? (
            <p className="muted data-legend">
              <span>
                <span className="data-dot" data-state="confirmed" aria-hidden />
                {t('dataViews.state.confirmed')}
              </span>
              <span>
                <span className="data-dot" data-state="extracted" aria-hidden />
                {t('dataViews.state.extracted')}
              </span>
              <span>
                <span className="data-dot" data-state="uncertain" aria-hidden />
                {t('dataViews.state.uncertain')}
              </span>
              <span>{t('dataViews.legendMissing')}</span>
              {data.truncated ? <span>{t('dataViews.truncated')}</span> : null}
            </p>
          ) : null}
        </div>
      </div>
      {revisionRow && currentId && data ? (
        <RevisionPanel
          schemaId={currentId}
          row={revisionRow}
          columns={data.columns}
          onClose={() => {
            setRevisionRow(null);
          }}
        />
      ) : null}
    </div>
  );
}
