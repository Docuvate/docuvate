// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  ExtractionSchemaDefinition,
  ExtractionSchemaDto,
  ExtractionSchemaFieldDefinition,
  TagDto,
} from '@docuvate/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CircleCheck, History, Pencil, Plus, Rocket } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { useToastNotify } from '../../components/save/ToastProvider';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Dialog, DialogBody, DialogFooter, DialogHeader } from '../../components/ui/Dialog';
import { Input } from '../../components/ui/Input';
import {
  activateExtractionSchemaVersion,
  deactivateExtractionSchema,
  deleteExtractionSchema,
  getExtractionSchema,
  listTags,
  publishExtractionSchema,
  updateExtractionSchema,
} from '../../lib/api';
import { formatUserFacingError } from '../../lib/apiErrors';
import { formatCustomerDate } from '../../lib/formatCustomerDate';
import { routes } from '../../lib/routes';
import { SchemaFieldEditor } from './SchemaFieldEditor';
import { FIELD_TYPE_ICONS, SCHEMA_ICONS } from './schemaIcons';
import { schemaField } from './schemaTemplates';

type Tab = 'fields' | 'assign' | 'versions';
type SaveState = 'idle' | 'saving' | 'saved' | 'error';
const SAVE_DELAY_MS = 600;

function uniqueKey(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}_${String(n)}`)) n += 1;
  return `${base}_${String(n)}`;
}

/** Draft edits stay local and save in the background; a newer edit is never overwritten. */
function useDraftAutosave(schema: ExtractionSchemaDto | undefined) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<ExtractionSchemaDefinition | null>(null);
  const [name, setName] = useState('');
  const [state, setState] = useState<SaveState>('idle');
  const revision = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!schema || loadedFor.current === schema.id) return;
    loadedFor.current = schema.id;
    setDraft(schema.draft);
    setName(schema.name);
  }, [schema]);

  const flush = useCallback(
    async (next: { draft?: ExtractionSchemaDefinition; name?: string }) => {
      if (!schema) return;
      const mine = ++revision.current;
      setState('saving');
      try {
        const saved = await updateExtractionSchema(schema.id, next);
        if (mine === revision.current) {
          queryClient.setQueryData(['extraction-schema', schema.id], saved);
          setState('saved');
        }
      } catch {
        if (mine === revision.current) setState('error');
      }
    },
    [queryClient, schema]
  );

  const schedule = useCallback(
    (next: { draft?: ExtractionSchemaDefinition; name?: string }) => {
      window.clearTimeout(timer.current);
      revision.current += 1;
      setState('saving');
      timer.current = window.setTimeout(() => void flush(next), SAVE_DELAY_MS);
    },
    [flush]
  );

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
    },
    []
  );

  const updateDraft = (
    updater: (current: ExtractionSchemaDefinition) => ExtractionSchemaDefinition
  ) => {
    setDraft((current) => {
      if (!current) return current;
      const next = updater(current);
      schedule({ draft: next, name: name.trim() || undefined });
      return next;
    });
  };
  const updateName = (value: string) => {
    setName(value);
    if (value.trim() && draft) schedule({ draft, name: value.trim() });
  };
  const retry = () => {
    if (draft) void flush({ draft, name: name.trim() || undefined });
  };
  return { draft, name, state, updateDraft, updateName, retry };
}

function SaveStatus({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  const { t } = useTranslation();
  if (state === 'idle') return null;
  if (state === 'error') {
    return (
      <span className="schema-save schema-save--error" role="status">
        {t('schemas.saveFailed')}{' '}
        <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      </span>
    );
  }
  return (
    <span className="schema-save muted" role="status">
      {state === 'saving' ? t('schemas.saving') : t('schemas.saved')}
    </span>
  );
}

function FieldsTab({
  draft,
  onChange,
}: {
  draft: ExtractionSchemaDefinition;
  onChange: (updater: (d: ExtractionSchemaDefinition) => ExtractionSchemaDefinition) => void;
}) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(0);
  const field = draft.fields.at(selected);
  const add = () => {
    const taken = new Set(draft.fields.map((f) => f.key));
    const next = schemaField(uniqueKey('new_field', taken), t('schemas.newFieldName'), 'text');
    onChange((d) => ({ ...d, fields: [...d.fields, next] }));
    setSelected(draft.fields.length);
  };
  const patch = (index: number, value: Partial<ExtractionSchemaFieldDefinition>) => {
    onChange((d) => ({
      ...d,
      fields: d.fields.map((f, i) => (i === index ? { ...f, ...value } : f)),
    }));
  };
  const remove = (index: number) => {
    onChange((d) => ({ ...d, fields: d.fields.filter((_, i) => i !== index) }));
    setSelected(Math.max(0, index - 1));
  };
  return (
    <div className="schema-fields">
      <aside className="schema-outline" aria-label={t('schemas.fieldsTab')}>
        <div className="schema-outline-head">
          <span>{t('schemas.fieldsTab')}</span>
          <button type="button" className="schema-outline-add" onClick={add}>
            <Plus size={15} strokeWidth={2} aria-hidden />
            <span>{t('schemas.addField')}</span>
          </button>
        </div>
        <ul>
          {draft.fields.map((f, index) => {
            const Icon = FIELD_TYPE_ICONS[f.fieldType];
            return (
              <li key={`${f.key}-${String(index)}`}>
                <button
                  type="button"
                  className="schema-outline-item"
                  aria-current={index === selected ? 'true' : undefined}
                  onClick={() => {
                    setSelected(index);
                  }}
                >
                  <Icon size={14} strokeWidth={1.9} aria-hidden />
                  <span className="schema-outline-name">{f.label || t('schemas.unnamed')}</span>
                  {f.required ? (
                    <span className="schema-required" title={t('schemas.required')}>
                      *
                    </span>
                  ) : null}
                  <span className="schema-outline-type">{t(`schemas.type.${f.fieldType}`)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
      <section className="schema-field-pane">
        {field ? (
          <SchemaFieldEditor
            key={selected}
            field={field}
            onChange={(value) => {
              patch(selected, value);
            }}
            onDelete={() => {
              remove(selected);
            }}
          />
        ) : (
          <div className="schema-empty">
            <p>{t('schemas.noFields')}</p>
            <Button type="button" variant="secondary" onClick={add}>
              <Plus size={16} strokeWidth={2} aria-hidden />
              {t('schemas.addField')}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}

function AssignTab({
  draft,
  tags,
  onChange,
}: {
  draft: ExtractionSchemaDefinition;
  tags: readonly TagDto[];
  onChange: (updater: (d: ExtractionSchemaDefinition) => ExtractionSchemaDefinition) => void;
}) {
  const { t } = useTranslation();
  const selected = new Set(draft.labelIds);
  const toggle = (id: string) => {
    onChange((d) => ({
      ...d,
      labelIds: d.labelIds.includes(id) ? d.labelIds.filter((x) => x !== id) : [...d.labelIds, id],
    }));
  };
  return (
    <div className="schema-tab-pad">
      <h2 className="schema-tab-title">{t('schemas.assignTitle')}</h2>
      <p className="muted">
        {draft.labelIds.length === 0 ? t('schemas.assignAll') : t('schemas.assignLabels')}
      </p>
      {tags.length === 0 ? (
        <p className="muted">
          {t('schemas.noLabels')} <Link to={routes.structureLabels}>{t('nav.labels')}</Link>
        </p>
      ) : (
        <div className="schema-label-list" role="group" aria-label={t('nav.labels')}>
          {tags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              className="schema-label"
              aria-pressed={selected.has(tag.id)}
              onClick={() => {
                toggle(tag.id);
              }}
            >
              {tag.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function VersionsTab({
  schema,
  busy,
  onActivate,
}: {
  schema: ExtractionSchemaDto;
  busy: boolean;
  onActivate: (version: number) => void;
}) {
  const { t, i18n } = useTranslation();
  return (
    <div className="schema-tab-pad">
      <h2 className="schema-tab-title">{t('schemas.versionsTab')}</h2>
      <ul className="schema-versions">
        {schema.hasUnpublishedChanges ? (
          <li className="schema-version schema-version--draft">
            <Pencil size={16} strokeWidth={1.9} aria-hidden />
            <span>
              <b>
                {t('schemas.draftVersion', { version: (schema.versions[0]?.version ?? 0) + 1 })}
              </b>
              <span className="muted">{t('schemas.draftLead')}</span>
            </span>
          </li>
        ) : null}
        {schema.versions.map((version) => {
          const active = version.version === schema.activeVersion;
          return (
            <li key={version.version} className="schema-version">
              {active ? (
                <CircleCheck size={16} strokeWidth={1.9} aria-hidden />
              ) : (
                <History size={16} strokeWidth={1.9} aria-hidden />
              )}
              <span>
                <b>
                  {t('schemas.versionLabel', { version: version.version })}
                  {active ? ` · ${t('schemas.stateActive')}` : ''}
                </b>
                <span className="muted">
                  {formatCustomerDate(version.createdAt, i18n.language)} ·{' '}
                  {t('schemas.fieldCount', { count: version.definition.fields.length })}
                  {version.note ? ` · ${version.note}` : ''}
                </span>
              </span>
              {active ? null : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    onActivate(version.version);
                  }}
                >
                  {t('schemas.restore')}
                </Button>
              )}
            </li>
          );
        })}
        {schema.versions.length === 0 && !schema.hasUnpublishedChanges ? (
          <li className="muted">{t('schemas.noVersions')}</li>
        ) : null}
      </ul>
    </div>
  );
}

/** One schema: fields, when it applies, and its versions. */
export function SchemaEditorPage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushSuccess, pushError } = useToastNotify();
  const schemaQuery = useQuery({
    queryKey: ['extraction-schema', id],
    queryFn: () => getExtractionSchema(id),
  });
  const tags = useQuery({ queryKey: ['tags', 'all'], queryFn: listTags });
  const schema = schemaQuery.data;
  const { draft, name, state, updateDraft, updateName, retry } = useDraftAutosave(schema);
  const [tab, setTab] = useState<Tab>('fields');
  const [busy, setBusy] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [note, setNote] = useState('');
  const publishTitleId = useId();
  const noteId = useId();

  const run = async (action: () => Promise<ExtractionSchemaDto | undefined>, success: string) => {
    setBusy(true);
    try {
      const next = await action();
      if (next) queryClient.setQueryData(['extraction-schema', id], next);
      await queryClient.invalidateQueries({ queryKey: ['extraction-schemas'] });
      await queryClient.invalidateQueries({ queryKey: ['recognized-fields'] });
      pushSuccess(success);
      return true;
    } catch (err) {
      pushError(formatUserFacingError(err, 'schemas.actionFailed'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (schemaQuery.isError) {
    return (
      <div className="page schemas-page" data-ux="page">
        <p className="error" role="alert">
          {formatUserFacingError(schemaQuery.error, 'schemas.loadFailed')}
        </p>
        <Link to={routes.schemas}>{t('schemas.backToList')}</Link>
      </div>
    );
  }
  if (!schema || !draft) {
    return (
      <div className="page schemas-page" data-ux="page">
        <p className="muted">{t('schemas.loading')}</p>
      </div>
    );
  }

  const Icon = SCHEMA_ICONS[schema.icon];
  const nextVersion = (schema.versions[0]?.version ?? 0) + 1;
  const canPublish = schema.hasUnpublishedChanges && draft.fields.length > 0 && state !== 'saving';
  const tabs: [Tab, string][] = [
    ['fields', t('schemas.fieldsTab')],
    ['assign', t('schemas.assignTab')],
    ['versions', t('schemas.versionsTab')],
  ];

  return (
    <div className="page schema-editor" data-ux="page" data-testid="schema-editor">
      <header className="schema-editor-head">
        <Link className="schema-back" to={routes.schemas} aria-label={t('schemas.backToList')}>
          <ArrowLeft size={16} strokeWidth={2} aria-hidden />
        </Link>
        <span className="schema-card-icon" aria-hidden>
          <Icon size={16} strokeWidth={1.9} />
        </span>
        <Input
          className="schema-name-input"
          aria-label={t('schemas.name')}
          data-ux="page-title"
          value={name}
          maxLength={80}
          onChange={(event) => {
            updateName(event.target.value);
          }}
        />
        <SaveStatus state={state} onRetry={retry} />
        <span className="schema-editor-actions">
          <span className={`schema-badge${schema.activeVersion ? ' schema-badge--active' : ''}`}>
            {schema.activeVersion
              ? t('schemas.versionActive', { version: schema.activeVersion })
              : t('schemas.stateDraft')}
          </span>
          {schema.activeVersion ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() =>
                void run(() => deactivateExtractionSchema(schema.id), t('schemas.deactivated'))
              }
            >
              {t('schemas.deactivate')}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => {
              setDeleteOpen(true);
            }}
          >
            {t('common.delete')}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!canPublish || busy}
            title={canPublish ? undefined : t('schemas.publishDisabled')}
            onClick={() => {
              setNote('');
              setPublishOpen(true);
            }}
          >
            <Rocket size={14} strokeWidth={2} aria-hidden />
            {t('schemas.publish', { version: nextVersion })}
          </Button>
        </span>
      </header>

      <div className="schema-tabs" role="tablist">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className="schema-tab"
            onClick={() => {
              setTab(key);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="schema-editor-body">
        {tab === 'fields' ? <FieldsTab draft={draft} onChange={updateDraft} /> : null}
        {tab === 'assign' ? (
          <AssignTab draft={draft} tags={tags.data ?? []} onChange={updateDraft} />
        ) : null}
        {tab === 'versions' ? (
          <VersionsTab
            schema={schema}
            busy={busy}
            onActivate={(version) =>
              void run(
                () => activateExtractionSchemaVersion(schema.id, version),
                t('schemas.restored', { version })
              )
            }
          />
        ) : null}
      </div>

      <Dialog
        open={publishOpen}
        busy={busy}
        onCancel={() => {
          setPublishOpen(false);
        }}
        aria-labelledby={publishTitleId}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void run(
              () => publishExtractionSchema(schema.id, note),
              t('schemas.published', { version: nextVersion })
            ).then((ok) => {
              if (ok) setPublishOpen(false);
            });
          }}
        >
          <DialogHeader
            title={t('schemas.publish', { version: nextVersion })}
            titleId={publishTitleId}
            description={t('schemas.publishLead')}
          />
          <DialogBody>
            <label className="schema-name-field" htmlFor={noteId}>
              <span>{t('schemas.note')}</span>
              <Input
                id={noteId}
                value={note}
                maxLength={200}
                placeholder={t('schemas.notePlaceholder')}
                onChange={(event) => {
                  setNote(event.target.value);
                }}
              />
            </label>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setPublishOpen(false);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={busy}>
              {t('schemas.publishConfirm')}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        title={t('schemas.deleteTitle', { name: schema.name })}
        description={t('schemas.deleteLead')}
        confirmLabel={t('common.delete')}
        tone="danger"
        busy={busy}
        onCancel={() => {
          setDeleteOpen(false);
        }}
        onConfirm={() => {
          void run(async () => {
            await deleteExtractionSchema(schema.id);
            return undefined;
          }, t('schemas.deleted')).then((ok) => {
            if (ok) navigate(routes.schemas);
          });
        }}
      />
    </div>
  );
}
