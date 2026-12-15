// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  ExtractionSchemaDefinition,
  ExtractionSchemaFieldDefinition,
  ExtractionSchemaFieldType,
  ExtractionSchemaIcon,
  RecognizedFieldDefinitionDto,
} from '@docuvate/contracts';

/**
 * Document currency (ISO 4217, e.g. EUR). Amounts printed without a symbol take it in data views,
 * so they can be summed per currency instead of being left out.
 */
export const CURRENCY_FIELD_KEY = 'currency';

interface SchemaTemplate {
  id: string;
  icon: ExtractionSchemaIcon;
  /** i18n key of the template name. */
  nameKey: string;
  fields: [key: string, labelKey: string, type: ExtractionSchemaFieldType, required: boolean][];
}

export function schemaField(
  key: string,
  label: string,
  fieldType: ExtractionSchemaFieldType,
  required = false
): ExtractionSchemaFieldDefinition {
  return {
    key,
    label,
    fieldType,
    required,
    description: '',
    positiveExamples: [],
    negativeExamples: [],
    showInFilter: false,
  };
}

export const SCHEMA_TEMPLATES: readonly SchemaTemplate[] = [
  {
    id: 'invoice',
    icon: 'receipt',
    nameKey: 'schemas.template.invoice',
    fields: [
      ['invoice_number', 'schemas.templateField.invoiceNumber', 'text', true],
      ['invoice_date', 'schemas.templateField.invoiceDate', 'date', true],
      ['vendor', 'schemas.templateField.vendor', 'text', true],
      ['total_amount', 'schemas.templateField.totalAmount', 'currency', true],
      ['tax_amount', 'schemas.templateField.taxAmount', 'currency', false],
      [CURRENCY_FIELD_KEY, 'schemas.templateField.currency', 'text', false],
      ['due_date', 'schemas.templateField.dueDate', 'date', false],
    ],
  },
  {
    id: 'energy',
    icon: 'zap',
    nameKey: 'schemas.template.energy',
    fields: [
      ['meter_number', 'schemas.templateField.meterNumber', 'text', true],
      ['billing_start', 'schemas.templateField.billingStart', 'date', true],
      ['billing_end', 'schemas.templateField.billingEnd', 'date', true],
      ['consumption', 'schemas.templateField.consumption', 'number', true],
      ['invoice_amount', 'schemas.templateField.invoiceAmount', 'currency', true],
      ['new_installment', 'schemas.templateField.newInstallment', 'currency', false],
      [CURRENCY_FIELD_KEY, 'schemas.templateField.currency', 'text', false],
    ],
  },
  {
    id: 'contract',
    icon: 'file-signature',
    nameKey: 'schemas.template.contract',
    fields: [
      ['contract_party', 'schemas.templateField.contractParty', 'text', true],
      ['contract_start', 'schemas.templateField.contractStart', 'date', true],
      ['monthly_amount', 'schemas.templateField.monthlyAmount', 'currency', false],
      [CURRENCY_FIELD_KEY, 'schemas.templateField.currency', 'text', false],
      ['notice_period', 'schemas.templateField.noticePeriod', 'text', false],
    ],
  },
];

export function templateDefinition(
  template: SchemaTemplate,
  translate: (key: string) => string
): ExtractionSchemaDefinition {
  return {
    fields: template.fields.map(([key, labelKey, type, required]) =>
      schemaField(key, translate(labelKey), type, required)
    ),
    labelIds: [],
  };
}

/** Existing recognized fields become a schema draft; their label gates become its labels. */
export function definitionFromRecognizedFields(
  fields: readonly RecognizedFieldDefinitionDto[]
): ExtractionSchemaDefinition {
  const labelIds = [...new Set(fields.flatMap((field) => field.gateLabelIds))];
  return {
    fields: fields.map((field) => ({
      ...schemaField(field.key, field.label, field.fieldType),
      showInFilter: field.showInFilter,
    })),
    labelIds,
  };
}
