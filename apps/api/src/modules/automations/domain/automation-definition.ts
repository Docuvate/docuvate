// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  AUTOMATION_ACTIONS,
  AUTOMATION_ANSWER_ACTIONS,
  AUTOMATION_EVENTS,
  AUTOMATION_LIMITS,
  AUTOMATION_OPERATORS,
  AUTOMATION_VALUE_TYPES,
  type AutomationDefinition,
  type AutomationExtensionId,
  DATE_FIELD_ROLES,
} from '@docuvate/contracts';
import { z } from 'zod';

import { ValidationError } from '../../../shared/domain/errors.js';

const L = AUTOMATION_LIMITS;
const value = z
  .union([
    z.string().max(L.textMax),
    z.number(),
    z.object({ amount: z.number(), currency: z.string().regex(/^[A-Z]{3}$/) }),
    z.null(),
  ])
  .default(null);
const text = z.object({
  de: z.string().max(L.textMax).default(''),
  en: z.string().max(L.textMax).default(''),
});
const effect = {
  value,
  payload: z.enum(['file', 'csv']).optional(),
  order: z.string().max(L.textMax).optional(),
  options: z.record(z.string().max(40), z.string().max(200)).optional(),
};

const extensionId = z.custom<AutomationExtensionId>(
  (v) => typeof v === 'string' && /^x:[a-z][a-z0-9-]{0,38}$/.test(v)
);

const definitionSchema = z.object({
  parameters: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        name: z.string().max(L.nameMax),
        type: z.enum(AUTOMATION_VALUE_TYPES),
        value,
      })
    )
    .max(L.parameters),
  events: z
    .array(
      z.object({
        id: z.enum(AUTOMATION_EVENTS).or(extensionId),
        role: z.enum(DATE_FIELD_ROLES).nullish(),
        days: value.optional(),
      })
    )
    .max(L.events),
  mode: z.enum(['all', 'any']),
  conditions: z
    .array(
      z.object({ subject: z.string().max(200), operator: z.enum(AUTOMATION_OPERATORS), value })
    )
    .max(L.conditions),
  actions: z
    .array(z.object({ id: z.enum(AUTOMATION_ACTIONS).or(extensionId), ...effect }))
    .max(L.actions),
  question: z
    .object({
      text,
      answers: z
        .array(
          z.object({
            id: z.enum([...AUTOMATION_ACTIONS, ...AUTOMATION_ANSWER_ACTIONS]).or(extensionId),
            label: text,
            field: z.string().max(200).nullish(),
            ...effect,
          })
        )
        .max(L.answers),
    })
    .nullable(),
});

/** Untrusted input (a request, a stored row) to a definition; unknown keys are dropped. */
export function parseAutomationDefinition(input: unknown): AutomationDefinition {
  const parsed = definitionSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(`Ungültige Automation: ${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}
