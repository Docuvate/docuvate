// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  Hand,
  type LucideIcon,
  MousePointer2,
  SquareDashed,
  Table2,
  TextSelect,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Active page tool — left rail, always available on the PDF. */
export type DocumentEditorTool = 'select' | 'box' | 'text' | 'table' | 'pan';

const RAIL_TOOLS: readonly {
  value: DocumentEditorTool;
  icon: LucideIcon;
  labelKey: string;
  hintKey: string;
  shortcut: string;
}[] = [
  {
    value: 'select',
    icon: MousePointer2,
    labelKey: 'documents.toolRail.select',
    hintKey: 'documents.toolRail.selectHint',
    shortcut: 'V',
  },
  {
    value: 'box',
    icon: SquareDashed,
    labelKey: 'documents.toolRail.box',
    hintKey: 'documents.toolRail.boxHint',
    shortcut: 'B',
  },
  {
    value: 'text',
    icon: TextSelect,
    labelKey: 'documents.toolRail.text',
    hintKey: 'documents.toolRail.textHint',
    shortcut: 'T',
  },
  {
    value: 'table',
    icon: Table2,
    labelKey: 'documents.toolRail.table',
    hintKey: 'documents.toolRail.tableHint',
    shortcut: 'G',
  },
  {
    value: 'pan',
    icon: Hand,
    labelKey: 'documents.toolRail.pan',
    hintKey: 'documents.toolRail.panHint',
    shortcut: 'H',
  },
];

interface DocumentToolRailProps {
  value: DocumentEditorTool;
  onChange: (tool: DocumentEditorTool) => void;
}

/**
 * Labeled page tools (icon + name + shortcut). One active; object verbs stay in the context ribbon.
 */
export function DocumentToolRail({ value, onChange }: DocumentToolRailProps) {
  const { t } = useTranslation();
  const activeTool = RAIL_TOOLS.find((tool) => tool.value === value) ?? RAIL_TOOLS[0];

  return (
    <div className="document-tool-rail-stack">
      <div
        className="document-tool-rail"
        role="toolbar"
        aria-label={t('documents.toolRail.aria')}
        data-testid="document-tool-rail"
      >
        <p className="document-tool-rail-caption">{t('documents.toolRail.caption')}</p>
        {RAIL_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const label = t(tool.labelKey);
          const active = value === tool.value;
          return (
            <button
              key={tool.value}
              type="button"
              className={
                active
                  ? 'document-tool-rail-btn document-tool-rail-btn--active'
                  : 'document-tool-rail-btn'
              }
              aria-pressed={active}
              aria-keyshortcuts={tool.shortcut}
              data-testid={`document-tool-rail-${tool.value}`}
              data-tool={tool.value}
              title={`${label} (${tool.shortcut}) — ${t(tool.hintKey)}`}
              onClick={() => {
                onChange(tool.value);
              }}
            >
              <Icon size={16} strokeWidth={1.75} aria-hidden />
              <span className="document-tool-rail-btn-label">{label}</span>
              <kbd className="document-tool-rail-btn-key">{tool.shortcut}</kbd>
            </button>
          );
        })}
      </div>
      {activeTool ? (
        <p className="document-tool-rail-hint" data-testid="document-tool-rail-hint">
          {t(activeTool.hintKey)}
        </p>
      ) : null}
    </div>
  );
}

/** Map rail tool → existing page selection behavior. */
export function selectionToolFromEditorTool(tool: DocumentEditorTool): 'none' | 'text' | 'rect' {
  switch (tool) {
    case 'text':
      return 'text';
    case 'box':
    case 'table':
      return 'rect';
    case 'select':
    case 'pan':
      return 'none';
    default: {
      const never: never = tool;
      return never;
    }
  }
}
