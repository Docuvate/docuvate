// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractedField } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { ValidationError } from '../../../shared/domain/errors.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { valueFitsFieldType } from '../../search/domain/normalize-field-value.js';
import { loadFieldDefinitionLookup } from '../../search/infrastructure/document-field-value-index.js';

/** Refuses values a person is about to store that cannot be read as the field's type. */
@Injectable()
export class FieldValueTypeCheck {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  /**
   * `before` holds the stored fields: an unchanged value never blocks saving another field. A
   * value that becomes confirmed counts as changed.
   */
  async assertFits(
    userId: string,
    next: readonly ExtractedField[],
    before: readonly ExtractedField[] = []
  ): Promise<void> {
    const stored = new Map(before.map((field) => [field.key, field]));
    const changed = next.filter((field) => {
      const old = stored.get(field.key);
      return (
        old?.value !== field.value || (field.userConfirmed === true && old.userConfirmed !== true)
      );
    });
    if (changed.length === 0) return;
    const definitions = await loadFieldDefinitionLookup(this.pool, userId);
    for (const field of changed) {
      const type =
        definitions.get(field.key)?.fieldType ?? definitions.get(`global:${field.key}`)?.fieldType;
      if (type && !valueFitsFieldType(field.value, type)) {
        throw new ValidationError('documents.fieldValueTypeMismatch');
      }
    }
  }
}
