// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  EXTRACTION_SCHEMA_FIELD_TYPES,
  type ExtractionSchemaFieldDefinition,
} from '@docuvate/contracts';
import { Trash2, X } from 'lucide-react';
import { type FormEvent, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { IconButton } from '../../components/ui/IconButton';
import { Input } from '../../components/ui/Input';
import { Switch } from '../../components/ui/Switch';
import { Textarea } from '../../components/ui/Textarea';
import { FIELD_TYPE_ICONS } from './schemaIcons';

interface ExampleListProps {
  label: string;
  placeholder: string;
  values: readonly string[];
  onChange: (next: string[]) => void;
}

function ExampleList({ label, placeholder, values, onChange }: ExampleListProps) {
  const { t } = useTranslation();
  const inputId = useId();
  const [draft, setDraft] = useState('');
  const add = (event: FormEvent) => {
    event.preventDefault();
    const value = draft.trim();
    if (!value || values.includes(value)) {
      setDraft('');
      return;
    }
    onChange([...values, value]);
    setDraft('');
  };
  return (
    <div className="schema-form-row schema-form-row--top">
      <label htmlFor={inputId}>{label}</label>
      <div>
        {values.length > 0 ? (
          <ul className="schema-examples">
            {values.map((value) => (
              <li key={value} className="schema-example">
                <span>{value}</span>
                <button
                  type="button"
                  aria-label={t('schemas.removeExample', { value })}
                  onClick={() => {
                    onChange(values.filter((v) => v !== value));
                  }}
                >
                  <X size={12} strokeWidth={2} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <form onSubmit={add}>
          <Input
            id={inputId}
            value={draft}
            maxLength={200}
            placeholder={placeholder}
            onChange={(event) => {
              setDraft(event.target.value);
            }}
          />
        </form>
      </div>
    </div>
  );
}

interface SchemaFieldEditorProps {
  field: ExtractionSchemaFieldDefinition;
  onChange: (patch: Partial<ExtractionSchemaFieldDefinition>) => void;
  onDelete: () => void;
}

/** Everything that defines one field: meaning, type, examples. */
export function SchemaFieldEditor({ field, onChange, onDelete }: SchemaFieldEditorProps) {
  const { t } = useTranslation();
  const nameId = useId();
  const descId = useId();
  const keyId = useId();
  return (
    <div className="schema-field-editor" data-testid="schema-field-editor">
      <div className="schema-field-name">
        <Input
          id={nameId}
          className="schema-field-name-input"
          aria-label={t('schemas.fieldName')}
          value={field.label}
          maxLength={80}
          onChange={(event) => {
            onChange({ label: event.target.value });
          }}
        />
        <IconButton
          type="button"
          icon={Trash2}
          label={t('schemas.deleteField')}
          onClick={onDelete}
        />
      </div>

      <div className="schema-form-row schema-form-row--top">
        <label htmlFor={descId}>{t('schemas.meaning')}</label>
        <Textarea
          id={descId}
          rows={2}
          maxLength={500}
          placeholder={t('schemas.meaningPlaceholder')}
          value={field.description}
          onChange={(event) => {
            onChange({ description: event.target.value });
          }}
        />
      </div>

      <div className="schema-form-row schema-form-row--top">
        <span className="schema-form-label">{t('schemas.dataType')}</span>
        <div className="schema-type-grid" role="group" aria-label={t('schemas.dataType')}>
          {EXTRACTION_SCHEMA_FIELD_TYPES.map((type) => {
            const Icon = FIELD_TYPE_ICONS[type];
            return (
              <button
                key={type}
                type="button"
                aria-pressed={field.fieldType === type}
                onClick={() => {
                  onChange({ fieldType: type });
                }}
              >
                <Icon size={14} strokeWidth={1.9} aria-hidden />
                {t(`schemas.type.${type}`)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="schema-form-row">
        <span className="schema-form-label">{t('schemas.required')}</span>
        <Switch
          label={field.required ? t('schemas.requiredOn') : t('schemas.requiredOff')}
          checked={field.required}
          onCheckedChange={(required) => {
            onChange({ required });
          }}
        />
      </div>

      <ExampleList
        label={t('schemas.positiveExamples')}
        placeholder={t('schemas.positivePlaceholder')}
        values={field.positiveExamples}
        onChange={(positiveExamples) => {
          onChange({ positiveExamples });
        }}
      />
      <ExampleList
        label={t('schemas.negativeExamples')}
        placeholder={t('schemas.negativePlaceholder')}
        values={field.negativeExamples}
        onChange={(negativeExamples) => {
          onChange({ negativeExamples });
        }}
      />
      <p className="muted schema-hint">{t('schemas.examplesHint')}</p>

      <details className="schema-advanced">
        <summary>{t('schemas.advanced')}</summary>
        <div className="schema-form-row">
          <label htmlFor={keyId}>{t('schemas.technicalKey')}</label>
          <Input
            id={keyId}
            value={field.key}
            maxLength={64}
            onChange={(event) => {
              onChange({ key: event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') });
            }}
          />
        </div>
        <div className="schema-form-row">
          <span className="schema-form-label">{t('schemas.libraryFilter')}</span>
          <Switch
            label={t('schemas.libraryFilterLabel')}
            checked={field.showInFilter}
            onCheckedChange={(showInFilter) => {
              onChange({ showInFilter });
            }}
          />
        </div>
      </details>
    </div>
  );
}
