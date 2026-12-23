// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { AutomationTemplate } from './automation-templates.js';
import { AUTOMATIONS_EN, CATEGORIES_EN, LABEL_SETS_EN, SCHEMAS_EN } from './catalog-en.js';
import type { LabelSetEntry } from './label-catalog.js';
import { MARKETPLACE_CATEGORIES, type SchemaCatalogEntry } from './schema-catalog.js';

export type CatalogLocale = 'de' | 'en';

// Entries keep their id, field keys, types and roles in every language; only words change. Whatever
// has no translation, such as an entry submitted by a user, stays as it was written.
const own = <T>(texts: Record<string, T>, key: string): T | undefined =>
  Object.hasOwn(texts, key) ? texts[key] : undefined;

export function localizeCategory(id: string, locale: CatalogLocale): string {
  const german = MARKETPLACE_CATEGORIES.find((c) => c.id === id)?.label ?? id;
  return locale === 'en' ? (own(CATEGORIES_EN, id) ?? german) : german;
}

export function localizeSchema<T extends SchemaCatalogEntry>(entry: T, locale: CatalogLocale): T {
  const texts = locale === 'en' ? own(SCHEMAS_EN, entry.id) : undefined;
  if (!texts) return entry;
  return {
    ...entry,
    name: texts.name,
    description: texts.description,
    tags: texts.tags ?? entry.tags,
    fields: entry.fields.map((field) => {
      const translated = own(texts.fields, field.key);
      if (!translated) return field;
      const [label, description, examples] = translated;
      return {
        ...field,
        label,
        description: description ?? field.description,
        examples: examples ?? field.examples,
      };
    }),
  };
}

export function localizeLabelSet<T extends LabelSetEntry>(entry: T, locale: CatalogLocale): T {
  const texts = locale === 'en' ? own(LABEL_SETS_EN, entry.id) : undefined;
  if (!texts) return entry;
  return {
    ...entry,
    name: texts.name,
    description: texts.description,
    tags: texts.tags ?? entry.tags,
    labels: entry.labels.map((label) => {
      const translated = own(texts.labels, label.name);
      return translated ? { ...label, name: translated[0], description: translated[1] } : label;
    }),
  };
}

export function localizeAutomation(
  entry: AutomationTemplate,
  locale: CatalogLocale
): AutomationTemplate {
  const texts = locale === 'en' ? own(AUTOMATIONS_EN, entry.id) : undefined;
  if (!texts) return entry;
  return {
    ...entry,
    name: texts.name,
    desc: texts.description,
    definition: {
      ...entry.definition,
      parameters: entry.definition.parameters.map((p) => ({
        ...p,
        name: own(texts.parameters, p.id) ?? p.name,
      })),
    },
  };
}
