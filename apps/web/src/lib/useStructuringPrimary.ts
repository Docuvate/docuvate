// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useCallback, useState } from 'react';

import type { StructuringAspect } from './structuringAspects';
import {
  aspectForPrimary,
  commandForPrimary,
  primaryForAspect,
  type StructuringCommand,
  type StructuringPrimary,
} from './structuringRibbon';

function initialPrimaryFromSearch(search: string): StructuringPrimary | null {
  // Lazy import avoided: parse inline to keep hook free of router coupling at module load.
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const raw = params.get('aspect');
  if (
    raw === 'text' ||
    raw === 'image' ||
    raw === 'table' ||
    raw === 'layout' ||
    raw === 'fields'
  ) {
    return primaryForAspect(raw);
  }
  if (raw === 'ocr') return 'text';
  if (raw === 'labels') return 'fields';
  const tab = params.get('tab');
  if (tab === 'fields' || tab === 'labels') return 'fields';
  return null;
}

/** One primary focus for the document chrome, seeded synchronously from the URL. */
export function useStructuringPrimary(initialSearch?: string): {
  primary: StructuringPrimary | null;
  textOpen: boolean;
  textEditing: boolean;
  activeAspect: StructuringAspect | null;
  onTextOpenChange: (open: boolean) => void;
  setTextEditing: (editing: boolean) => void;
  select: (primary: StructuringPrimary) => StructuringCommand;
  /** Clear mode when navigating to another document id. */
  reset: () => void;
} {
  const seeded = initialSearch ? initialPrimaryFromSearch(initialSearch) : null;
  const seededCommand = seeded ? commandForPrimary(seeded) : null;
  const [primary, setPrimary] = useState<StructuringPrimary | null>(seeded);
  const [textOpen, setTextOpen] = useState(seededCommand?.stage === 'text');
  const [textEditing, setTextEditing] = useState(seededCommand?.stage === 'text');

  const onTextOpenChange = useCallback((open: boolean) => {
    if (open) {
      // The view menu opens the reading text. The Text ribbon primary turns editing on.
      setPrimary('text');
      setTextOpen(true);
      setTextEditing(false);
      return;
    }
    setTextOpen(false);
    setTextEditing(false);
    setPrimary((current) => {
      if (current === 'text') return null;
      return current;
    });
  }, []);

  const select = useCallback((next: StructuringPrimary) => {
    const command = commandForPrimary(next);
    setPrimary(command.primary);
    const textStage = command.stage === 'text';
    setTextOpen(textStage);
    // Text prüfen opens as a layout-preserving editor (WYSIWYG); toggle still turns editing off.
    setTextEditing(textStage);
    return command;
  }, []);

  const reset = useCallback(() => {
    setPrimary(null);
    setTextOpen(false);
    setTextEditing(false);
  }, []);

  return {
    primary,
    textOpen,
    textEditing,
    activeAspect: primary ? aspectForPrimary(primary) : null,
    onTextOpenChange,
    setTextEditing,
    select,
    reset,
  };
}
