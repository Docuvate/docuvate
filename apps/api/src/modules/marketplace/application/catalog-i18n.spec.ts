// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  AUTOMATION_TEMPLATES,
  BUILTIN_LABEL_SETS,
  BUILTIN_SCHEMA_CATALOG,
  localizeAutomation,
  localizeCategory,
  localizeLabelSet,
  localizeSchema,
  MARKETPLACE_CATEGORIES,
} from '@docuvate/contracts';
import { describe, expect, it } from 'vitest';

/** Words that are the same in both languages. */
const SAME = new Set([
  ...['Bank', 'IBAN', 'Patient', 'Name', 'Position', 'Status', 'Investor', 'Partner'],
  ...['Gas', 'Internet', 'Streaming', 'kWh, m³ …'],
]);
const german = (text: string) =>
  /[äöüß]|\b(und|der|die|das|oder|mit|für|von)\b/i.test(text.replace(/GOÄ|GTÜ|TÜV|TVöD/g, ''));

/** Every new or changed entry needs its English text; this names the ones that lack it. */
function check(at: string, de: string, en: string, missing: string[]) {
  if (!de && !en) return;
  if (!en || (en === de && !SAME.has(de)) || german(en)) missing.push(`${at}: ${en || '-'}`);
}

describe('English texts of the shipped marketplace', () => {
  it('cover every schema, field, label set, label, automation and category', () => {
    const missing: string[] = [];
    for (const de of BUILTIN_SCHEMA_CATALOG) {
      const en = localizeSchema(de, 'en');
      check(de.id, de.name, en.name, missing);
      check(de.id, de.description, en.description, missing);
      expect(en.tags).toHaveLength(de.tags.length);
      de.fields.forEach((f, i) => {
        const at = `${de.id}.${f.key}`;
        const translated = en.fields[i];
        check(at, f.label, translated.label, missing);
        check(at, f.description, translated.description, missing);
        for (const x of translated.examples) if (german(x)) missing.push(`${at}: ${x}`);
        expect({ ...translated, label: '', description: '', examples: [] }).toEqual({
          ...f,
          label: '',
          description: '',
          examples: [],
        });
      });
    }
    for (const de of BUILTIN_LABEL_SETS) {
      const en = localizeLabelSet(de, 'en');
      check(de.id, de.name, en.name, missing);
      check(de.id, de.description, en.description, missing);
      de.labels.forEach((l, i) => {
        check(`${de.id}.${l.name}`, l.name, en.labels[i].name, missing);
        check(`${de.id}.${l.name}`, l.description, en.labels[i].description, missing);
      });
    }
    for (const de of AUTOMATION_TEMPLATES) {
      const en = localizeAutomation(de, 'en');
      check(de.id, de.name, en.name, missing);
      check(de.id, de.desc, en.desc, missing);
      de.definition.parameters.forEach((p, i) => {
        check(`${de.id}.${p.id}`, p.name, en.definition.parameters[i].name, missing);
      });
    }
    for (const c of MARKETPLACE_CATEGORIES) {
      check(c.id, c.label, localizeCategory(c.id, 'en'), missing);
    }
    expect(missing).toEqual([]);
  });

  it('leave German and entries from users as they are', () => {
    const [entry] = BUILTIN_SCHEMA_CATALOG;
    expect(localizeSchema(entry, 'de')).toBe(entry);
    const community = { ...entry, id: 'constructor', name: 'Hundesteuer' };
    expect(localizeSchema(community, 'en')).toBe(community);
  });
});
