// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
  Boxes,
  Braces,
  Cpu,
  DatabaseBackup,
  KeyRound,
  Lightbulb,
  Scale,
  Ship,
  Milestone,
  MousePointerClick,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getDocsExtended } from '../content/docsExtended';
import { useLocale } from '../context/LocaleContext';

const ICON_BY_SLUG: [RegExp, LucideIcon][] = [
  [/vergleiche|comparisons/, Scale],
  [/benutzen|using/, MousePointerClick],
  [/paperless/, ArrowRightLeft],
  [/ausblick|outlook/, Milestone],
  [/motivation/, Lightbulb],
  [/archite/, Boxes],
  [/backup/, DatabaseBackup],
  [/model/, Cpu],
  [/kubernetes/, Ship],
  [/\/api$/, Braces],
  [/sdks/, BookOpen],
  [/service/, KeyRound],
];

/** Entry points into the docs, one card per page in the sidebar (except the overview itself). */
export function DocsCards() {
  const { locale, localizePath } = useLocale();
  const groups = getDocsExtended(locale).nav;
  const seen = new Set<string>();
  const items = groups
    .flatMap((g) => g.items.map((i) => ({ ...i, group: g.title })))
    .filter((i) => {
      const base = i.path.split('#')[0] ?? '';
      if (base === '/docs' || seen.has(base)) return false;
      seen.add(base);
      return true;
    })
    .slice(0, 12);
  return (
    <ul className="docs-cards">
      {items.map((i) => {
        const Icon = ICON_BY_SLUG.find(([re]) => re.test(i.path))?.[1] ?? BookOpen;
        return (
          <li key={i.path}>
            <Link to={localizePath(i.path)}>
              <span className="docs-card-icon" aria-hidden="true">
                <Icon size={18} strokeWidth={1.8} />
              </span>
              <span className="docs-card-text">
                <small>{i.group}</small>
                <strong>{i.label}</strong>
              </span>
              <ArrowRight className="docs-card-arrow" size={16} aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
