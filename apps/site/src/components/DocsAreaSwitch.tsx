// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { BookOpen, Palette, Terminal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLocale } from '../context/LocaleContext';
import { useDocsArea } from '../hooks/useDocsArea';

const ICONS = { cloud: BookOpen, technical: Terminal, design: Palette };

/** Switches between the docs for people who use Docuvate and those for hosting and development, and the design
 * system. */
export function DocsAreaSwitch() {
  const { content, localizePath } = useLocale();
  const { area, areas } = useDocsArea();
  return (
    <nav className="docs-areas" aria-label={content.nav.docs}>
      {(['cloud', 'technical', 'design'] as const).map((key) => {
        const Icon = ICONS[key];
        return (
          <Link
            key={key}
            to={localizePath(areas[key].home)}
            aria-current={area === key ? 'true' : undefined}
          >
            <Icon size={16} aria-hidden="true" />
            {areas[key].label}
          </Link>
        );
      })}
    </nav>
  );
}
