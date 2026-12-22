// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  type DeadlineDto,
  type DeadlineListDto,
  isAmountFieldRole,
  isDateFieldRole,
  type UnreadableDeadlineDto,
} from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

import { ValidationError } from '../../../shared/domain/errors.js';
import { parseDateValue } from '../../search/domain/normalize-field-value.js';
import { activeDefinition } from '../domain/extraction-schema.js';
import { PgDeadlineRepository } from '../infrastructure/pg-deadline.repository.js';
import { PgExtractionSchemaRepository } from '../infrastructure/pg-extraction-schema.repository.js';

const MAX_RANGE_DAYS = 1100;
const MAX_ITEMS = 2000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const CURRENCY_SYMBOLS = new Map([
  ['€', 'EUR'],
  ['$', 'USD'],
  ['£', 'GBP'],
]);

/** ISO 4217 code named in an amount's text, or null (then the amount is never summed). */
export function currencyOfAmountText(text: string): string | null {
  const m = /€|\bEUR\b|\bCHF\b|\bUSD\b|\$|£|\bGBP\b/.exec(text);
  if (!m) return null;
  return CURRENCY_SYMBOLS.get(m[0]) ?? m[0];
}

function daysBetween(from: string, to: string): number {
  return (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
}

export function assertDateRange(from: string, to: string): void {
  if (
    !ISO_DATE.test(from) ||
    !ISO_DATE.test(to) ||
    Number.isNaN(Date.parse(from)) ||
    Number.isNaN(Date.parse(to))
  ) {
    throw new ValidationError('Zeitraum braucht from und to als JJJJ-MM-TT');
  }
  const days = daysBetween(from, to);
  if (days < 0) throw new ValidationError('from muss vor to liegen');
  if (days > MAX_RANGE_DAYS) throw new ValidationError('Zeitraum ist zu lang');
}

/**
 * Deadlines are the current values of schema fields with a date role (due date, notice deadline,
 * term end …) across every active schema. Unconfirmed values are included and marked, because a
 * missed deadline costs more than an unconfirmed one shown with a warning.
 */
@Injectable()
export class DeadlinesService {
  constructor(
    private readonly schemas: PgExtractionSchemaRepository,
    private readonly values: PgDeadlineRepository
  ) {}

  async list(tenantId: string, from: string, to: string): Promise<DeadlineListDto> {
    assertDateRange(from, to);
    const items: DeadlineDto[] = [];
    const unreadable: UnreadableDeadlineDto[] = [];
    for (const schema of await this.schemas.list(tenantId)) {
      const definition = activeDefinition(schema);
      if (!definition) continue;
      const dateFields = definition.fields.filter((f) => isDateFieldRole(f.role));
      if (dateFields.length === 0) continue;
      const amountFields = definition.fields.filter((f) => isAmountFieldRole(f.role));
      const { dates, amounts } = await this.values.datedValues(tenantId, {
        labelIds: definition.labelIds,
        dateKeys: dateFields.map((f) => f.key),
        amountKeys: amountFields.map((f) => f.key),
        from,
        to,
        limit: MAX_ITEMS,
      });
      for (const row of dates) {
        const field = dateFields.find((f) => f.key === row.fieldKey);
        if (!field || !isDateFieldRole(field.role)) continue;
        // Values saved before the field had a type carry no date column: read them here.
        const date = row.date ?? parseDateValue(row.text);
        if (!date) {
          unreadable.push({
            documentId: row.documentId,
            documentTitle: row.title,
            fieldKey: field.key,
            fieldLabel: field.label,
            role: field.role,
            text: row.text.trim().slice(0, 200),
          });
          continue;
        }
        if (date < from || date > to) continue;
        // The first amount field (in schema order) that has a number for this document.
        const amountField = amountFields.find((f) =>
          amounts.some(
            (a) => a.documentId === row.documentId && a.fieldKey === f.key && a.numeric !== null
          )
        );
        const amount = amountField
          ? amounts.find((a) => a.documentId === row.documentId && a.fieldKey === amountField.key)
          : undefined;
        items.push({
          documentId: row.documentId,
          documentTitle: row.title,
          schemaId: schema.id,
          schemaName: schema.name,
          fieldKey: field.key,
          fieldLabel: field.label,
          role: field.role,
          date,
          confirmed: row.confirmed,
          confidence: row.confidence,
          amount:
            amount && amountField && isAmountFieldRole(amountField.role) && amount.numeric !== null
              ? {
                  value: amount.numeric,
                  currency: currencyOfAmountText(amount.text),
                  role: amountField.role,
                  confirmed: amount.confirmed,
                }
              : null,
        });
      }
    }
    items.sort(
      (a, b) => a.date.localeCompare(b.date) || a.documentTitle.localeCompare(b.documentTitle)
    );
    return { from, to, items: items.slice(0, MAX_ITEMS), unreadable };
  }
}
