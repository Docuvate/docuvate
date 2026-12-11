// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { ChevronDown, type LucideIcon } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';

import { ribbonActionClass } from '../../lib/ribbonAction';
import { Popover } from '../ui/overlay/Popover';

type Tier = 'primary' | 'secondary' | 'tertiary';

interface RibbonButtonProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  tier?: Tier;
  disabled?: boolean;
  pressed?: boolean;
  /** Single key that runs the command; shown in the tooltip and announced. */
  shortcut?: string;
  /** Tooltip; defaults to the label plus the shortcut. */
  title?: string;
  testId?: string;
  /** Fold this label first when the band runs out of room (less frequent commands). */
  foldEarly?: boolean;
}

function tooltip(label: string, shortcut?: string, title?: string): string {
  if (title) return title;
  return shortcut ? `${label} (${shortcut})` : label;
}

/**
 * Ribbon command: icon plus label. On a narrow band the label folds away and stays the accessible
 * name and the tooltip, so the band never wraps.
 */
export function RibbonButton({
  icon: Icon,
  label,
  onClick,
  tier = 'tertiary',
  disabled = false,
  pressed,
  shortcut,
  title,
  testId,
  foldEarly = false,
}: RibbonButtonProps) {
  return (
    <button
      type="button"
      className={ribbonActionClass(tier, { className: foldEarly ? 'ribbon-fold-early' : '' })}
      disabled={disabled}
      aria-pressed={pressed}
      aria-keyshortcuts={shortcut}
      title={tooltip(label, shortcut, title)}
      data-testid={testId}
      onClick={onClick}
    >
      <Icon size={16} strokeWidth={2} aria-hidden />
      <span className="ribbon-label">{label}</span>
    </button>
  );
}

interface RibbonDropdownProps {
  icon: LucideIcon;
  label: string;
  /** Short state next to the label, e.g. an open count. */
  badge?: string;
  tier?: Tier;
  disabled?: boolean;
  testId?: string;
  /** Panel width class: galleries are wide, pickers narrow. */
  size?: 'narrow' | 'wide';
  /** Fold this label first when the band runs out of room. */
  foldEarly?: boolean;
  children: (close: () => void) => ReactNode;
}

/** Word-style gallery: a ribbon button that drops a panel below the band. */
export function RibbonDropdown({
  icon: Icon,
  label,
  badge,
  tier = 'tertiary',
  disabled = false,
  testId,
  size = 'narrow',
  foldEarly = false,
  children,
}: RibbonDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
  };
  return (
    <>
      <button
        ref={ref}
        type="button"
        className={ribbonActionClass(tier, {
          menu: true,
          className: foldEarly ? 'ribbon-fold-early' : '',
        })}
        aria-expanded={open}
        aria-haspopup="dialog"
        disabled={disabled}
        title={label}
        data-testid={testId}
        onClick={() => {
          setOpen((value) => !value);
        }}
      >
        <Icon size={16} strokeWidth={2} aria-hidden />
        <span className="ribbon-label">{label}</span>
        {badge ? <span className="ribbon-badge">{badge}</span> : null}
        <ChevronDown size={14} strokeWidth={2} aria-hidden />
      </button>
      <Popover
        open={open}
        onOpenChange={setOpen}
        referenceRef={ref}
        placement="bottom-start"
        className={`popover-surface ribbon-dropdown ribbon-dropdown--${size}`}
        role="dialog"
        aria-label={label}
        testId={testId ? `${testId}-panel` : undefined}
      >
        {children(close)}
      </Popover>
    </>
  );
}

export interface RibbonTabItem<T extends string> {
  id: T;
  label: string;
  icon?: LucideIcon;
  /** Open work on this tab, e.g. "2 offen". */
  badge?: string;
  /** Visual tone of the badge. */
  tone?: 'open' | 'done' | 'neutral';
  testId?: string;
}

/** Word-style tabs: choose which command band shows. Arrow keys move between tabs. */
export function RibbonTabs<T extends string>({
  label,
  items,
  active,
  onSelect,
}: {
  label: string;
  items: readonly RibbonTabItem<T>[];
  active: T;
  onSelect: (id: T) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <div className="ribbon-tabs" role="tablist" aria-label={label}>
      {items.map((item, index) => {
        const Icon = item.icon;
        const selected = item.id === active;
        return (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className={`ribbon-tab${selected ? ' active' : ''}`}
            data-testid={item.testId}
            onClick={() => {
              onSelect(item.id);
            }}
            onKeyDown={(event) => {
              const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
              if (step === 0) return;
              event.preventDefault();
              const next = (index + step + items.length) % items.length;
              refs.current[next]?.focus();
              onSelect(items[next].id);
            }}
          >
            {Icon ? <Icon size={14} strokeWidth={2} aria-hidden /> : null}
            <span>{item.label}</span>
            {item.badge ? (
              <span className={`ribbon-tab-badge ribbon-tab-badge--${item.tone ?? 'neutral'}`}>
                {item.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
