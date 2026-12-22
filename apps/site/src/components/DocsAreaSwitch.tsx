// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { BookOpen, Terminal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLocale } from '../context/LocaleContext';
import { useDocsArea } from '../hooks/useDocsArea';

/** Switches between the docs for people who use Docuvate and those for hosting and development. */
export function DocsAreaSwitch() {
  const { content, localizePath } = useLocale();
  const { area, areas } = useDocsArea();
  return (
    <nav className="docs-areas" aria-label={content.nav.docs}>
      {(['cloud', 'technical'] as const).map((key) => {
        const Icon = key === 'cloud' ? BookOpen : Terminal;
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
