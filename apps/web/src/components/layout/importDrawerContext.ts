// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createContext, useContext } from 'react';

interface ImportDrawerContextValue {
  open: () => void;
}

export const ImportDrawerContext = createContext<ImportDrawerContextValue>({
  open: () => undefined,
});

/** Opens the global import drawer (sidebar button, overview, shortcut). */
export function useImportDrawer(): ImportDrawerContextValue {
  return useContext(ImportDrawerContext);
}
