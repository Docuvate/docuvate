// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  ExtractionSchemaDefinition,
  ExtractionSchemaDto,
  ExtractionSchemaIcon,
  RecognizedFieldDefinitionDto,
} from '@docuvate/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { Copy, ListChecks, SquarePlus } from 'lucide-react';
import { type FormEvent, useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { Dialog, DialogBody, DialogFooter, DialogHeader } from '../../components/ui/Dialog';
import { Input } from '../../components/ui/Input';
import { createExtractionSchema } from '../../lib/api';
import { formatUserFacingError } from '../../lib/apiErrors';
import { routes } from '../../lib/routes';
import { SCHEMA_ICONS } from './schemaIcons';
import {
  definitionFromRecognizedFields,
  SCHEMA_TEMPLATES,
  templateDefinition,
} from './schemaTemplates';

type Source =
  | { kind: 'empty' }
  | { kind: 'fields' }
  | { kind: 'template'; id: string }
  | { kind: 'copy'; id: string };

interface NewSchemaDialogProps {
  open: boolean;
  onClose: () => void;
  schemas: readonly ExtractionSchemaDto[];
  looseFields: readonly RecognizedFieldDefinitionDto[];
}

function sameSource(a: Source, b: Source): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'template' && b.kind === 'template') return a.id === b.id;
  if (a.kind === 'copy' && b.kind === 'copy') return a.id === b.id;
  return true;
}

export function NewSchemaDialog({ open, onClose, schemas, looseFields }: NewSchemaDialogProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const nameId = useId();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [source, setSource] = useState<Source>({ kind: 'empty' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName('');
    setNameTouched(false);
    setSource({ kind: 'empty' });
    setError(null);
  }, [open]);

  const choose = (next: Source, suggestedName: string) => {
    setSource(next);
    if (!nameTouched) setName(suggestedName);
  };

  const build = (): { draft: ExtractionSchemaDefinition; icon: ExtractionSchemaIcon } => {
    if (source.kind === 'fields') {
      return { draft: definitionFromRecognizedFields(looseFields), icon: 'file-text' };
    }
    if (source.kind === 'template') {
      const template = SCHEMA_TEMPLATES.find((tpl) => tpl.id === source.id);
      if (template) return { draft: templateDefinition(template, t), icon: template.icon };
    }
    if (source.kind === 'copy') {
      const original = schemas.find((s) => s.id === source.id);
      if (original) return { draft: original.draft, icon: original.icon };
    }
    return { draft: { fields: [], labelIds: [] }, icon: 'file-text' };
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError(t('schemas.nameRequired'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { draft, icon } = build();
      const created = await createExtractionSchema({ name: name.trim(), icon, draft });
      await queryClient.invalidateQueries({ queryKey: ['extraction-schemas'] });
      onClose();
      navigate(routes.schema(created.id));
    } catch (err) {
      setError(formatUserFacingError(err, 'schemas.createFailed'));
    } finally {
      setBusy(false);
    }
  };

  const option = (key: string, next: Source, suggestedName: string, content: React.ReactNode) => (
    <button
      key={key}
      type="button"
      className="schema-source"
      aria-pressed={sameSource(source, next)}
      onClick={() => {
        choose(next, suggestedName);
      }}
    >
      {content}
    </button>
  );

  return (
    <Dialog open={open} onCancel={onClose} busy={busy} aria-labelledby={titleId}>
      <form onSubmit={(event) => void submit(event)}>
        <DialogHeader title={t('schemas.new')} titleId={titleId} onClose={onClose} showClose />
        <DialogBody className="schema-new-body">
          <div className="schema-source-list">
            {option(
              'empty',
              { kind: 'empty' },
              '',
              <>
                <SquarePlus size={18} strokeWidth={1.9} aria-hidden />
                <span>
                  <b>{t('schemas.sourceEmpty')}</b>
                  <span className="muted">{t('schemas.sourceEmptyLead')}</span>
                </span>
              </>
            )}
            {looseFields.length > 0
              ? option(
                  'fields',
                  { kind: 'fields' },
                  '',
                  <>
                    <ListChecks size={18} strokeWidth={1.9} aria-hidden />
                    <span>
                      <b>{t('schemas.sourceFields')}</b>
                      <span className="muted">
                        {t('schemas.sourceFieldsLead', { count: looseFields.length })}
                      </span>
                    </span>
                  </>
                )
              : null}
          </div>
          <p className="schema-section-label">{t('schemas.fromTemplate')}</p>
          <div className="schema-template-grid">
            {SCHEMA_TEMPLATES.map((template) => {
              const Icon = SCHEMA_ICONS[template.icon];
              const label = t(template.nameKey);
              return option(
                template.id,
                { kind: 'template', id: template.id },
                label,
                <>
                  <Icon size={16} strokeWidth={1.9} aria-hidden />
                  <span>{label}</span>
                </>
              );
            })}
          </div>
          {schemas.length > 0 ? (
            <>
              <p className="schema-section-label">{t('schemas.fromCopy')}</p>
              <div className="schema-template-grid">
                {schemas.map((schema) =>
                  option(
                    `copy-${schema.id}`,
                    { kind: 'copy', id: schema.id },
                    t('schemas.copyName', { name: schema.name }),
                    <>
                      <Copy size={16} strokeWidth={1.9} aria-hidden />
                      <span>{schema.name}</span>
                    </>
                  )
                )}
              </div>
            </>
          ) : null}
          <label className="schema-name-field" htmlFor={nameId}>
            <span>{t('schemas.name')}</span>
            <Input
              id={nameId}
              value={name}
              maxLength={80}
              placeholder={t('schemas.namePlaceholder')}
              onChange={(event) => {
                setName(event.target.value);
                setNameTouched(true);
              }}
            />
          </label>
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={busy}>
            {t('schemas.create')}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
