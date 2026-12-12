// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractionSchemaDto } from '@docuvate/contracts';
import { useQuery } from '@tanstack/react-query';
import { ListChecks, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { MascotEmptyState } from '../../components/ui/MascotEmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { listExtractionSchemas, listRecognizedFields } from '../../lib/api';
import { formatUserFacingError } from '../../lib/apiErrors';
import { routes } from '../../lib/routes';
import { NewSchemaDialog } from './NewSchemaDialog';
import { SCHEMA_ICONS } from './schemaIcons';

const SCHEMAS_QUERY_KEY = ['extraction-schemas'] as const;

function SchemaCard({ schema }: { schema: ExtractionSchemaDto }) {
  const { t, i18n } = useTranslation();
  const Icon = SCHEMA_ICONS[schema.icon];
  const active = schema.activeVersion !== null;
  const fieldCount = schema.draft.fields.length;
  return (
    <Link className="schema-card" to={routes.schema(schema.id)} data-testid="schema-card">
      <span className="schema-card-head">
        <span className="schema-card-icon" aria-hidden>
          <Icon size={18} strokeWidth={1.9} />
        </span>
        <span className="schema-card-title">
          <span className="schema-card-name">{schema.name}</span>
          <span className="schema-card-version">
            {active
              ? t('schemas.versionActive', { version: schema.activeVersion })
              : t('schemas.notPublished')}
          </span>
        </span>
        <span className={`schema-badge${active ? ' schema-badge--active' : ''}`}>
          {active ? t('schemas.stateActive') : t('schemas.stateDraft')}
        </span>
      </span>
      {schema.description ? <span className="schema-card-desc">{schema.description}</span> : null}
      <span className="schema-card-meta">
        <span>{t('schemas.fieldCount', { count: fieldCount })}</span>
        <span>
          {t('schemas.documentCount', {
            count: schema.documentCount,
            formatted: new Intl.NumberFormat(i18n.language).format(schema.documentCount),
          })}
        </span>
        {active && schema.hasUnpublishedChanges ? (
          <span className="schema-card-pending">{t('schemas.unpublishedChanges')}</span>
        ) : null}
      </span>
    </Link>
  );
}

/** Schema library: what Docuvate should understand about each kind of document. */
export function SchemasPage() {
  const { t } = useTranslation();
  const [newOpen, setNewOpen] = useState(false);
  const schemas = useQuery({ queryKey: SCHEMAS_QUERY_KEY, queryFn: listExtractionSchemas });
  const recognized = useQuery({ queryKey: ['recognized-fields'], queryFn: listRecognizedFields });

  const looseFields = useMemo(() => {
    const owned = new Set(
      (schemas.data ?? []).flatMap((schema) => {
        const active = schema.versions.find((v) => v.version === schema.activeVersion);
        return active ? active.definition.fields.map((f) => f.key) : [];
      })
    );
    return (recognized.data ?? []).filter((field) => !owned.has(field.key));
  }, [recognized.data, schemas.data]);

  return (
    <div className="page schemas-page" data-ux="page" data-testid="schemas-page">
      <PageHeader
        title={t('schemas.title')}
        description={t('schemas.lead')}
        actions={
          <Button
            type="button"
            onClick={() => {
              setNewOpen(true);
            }}
          >
            <Plus size={16} strokeWidth={2} aria-hidden />
            {t('schemas.new')}
          </Button>
        }
      />

      {schemas.isError ? (
        <div className="error" role="alert">
          <p>{formatUserFacingError(schemas.error, 'schemas.loadFailed')}</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void schemas.refetch()}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : null}

      {schemas.isPending ? <p className="muted">{t('schemas.loading')}</p> : null}

      {schemas.data?.length === 0 ? (
        <MascotEmptyState title={t('schemas.emptyTitle')} description={t('schemas.emptyLead')} />
      ) : null}

      {schemas.data && schemas.data.length > 0 ? (
        <div className="schema-grid">
          {schemas.data.map((schema) => (
            <SchemaCard key={schema.id} schema={schema} />
          ))}
        </div>
      ) : null}

      {looseFields.length > 0 ? (
        <section className="schema-loose" aria-labelledby="schema-loose-title">
          <h2 id="schema-loose-title" className="schema-section-title">
            <ListChecks size={16} strokeWidth={1.9} aria-hidden />
            {t('schemas.looseTitle')}
          </h2>
          <p className="muted">
            {t('schemas.looseLead', { count: looseFields.length })}{' '}
            <Link to={routes.structureRecognizedFields}>{t('schemas.looseManage')}</Link>
          </p>
        </section>
      ) : null}

      <NewSchemaDialog
        open={newOpen}
        onClose={() => {
          setNewOpen(false);
        }}
        schemas={schemas.data ?? []}
        looseFields={looseFields}
      />
    </div>
  );
}
