// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
  Boxes,
  Braces,
  CalendarClock,
  Cpu,
  DatabaseBackup,
  FolderTree,
  KeyRound,
  Layers,
  Lightbulb,
  ListChecks,
  Milestone,
  Package,
  Rocket,
  Ship,
  ShieldCheck,
  SlidersHorizontal,
  Table2,
  Upload,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLocale } from '../context/LocaleContext';
import { useDocsArea } from '../hooks/useDocsArea';

const ICON_BY_SLUG: [RegExp, LucideIcon][] = [
  [/erste-schritte|getting-started/, Rocket],
  [/konzepte|concepts/, BookOpen],
  [/motivation/, Lightbulb],
  [/import/, Upload],
  [/ordnen|organizing/, FolderTree],
  [/aufgaben|tasks/, ListChecks],
  [/automation/, Workflow],
  [/fristen|deadlines/, CalendarClock],
  [/vorgaenge|cases/, Layers],
  [/daten|\/data/, Table2],
  [/konto|account/, ShieldCheck],
  [/ausblick|outlook/, Milestone],
  [/config|konfig/, SlidersHorizontal],
  [/paperless/, ArrowRightLeft],
  [/archite/, Boxes],
  [/backup/, DatabaseBackup],
  [/model/, Cpu],
  [/kubernetes/, Ship],
  [/\/api$/, Braces],
  [/sdks/, Package],
  [/service/, KeyRound],
];

/** One card for every page of the current docs area, except its start page. */
export function DocsCards() {
  const { localizePath } = useLocale();
  const { nav } = useDocsArea();
  const items = nav.groups.flatMap((g) =>
    g.items.filter((i) => i.path !== nav.home).map((i) => ({ ...i, group: g.title }))
  );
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
