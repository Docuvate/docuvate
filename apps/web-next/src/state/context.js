// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* React context shared by all screens. */
import { createContext, useContext } from 'react';

/* ---------- app context ---------- */
export const Ctx = createContext(null);

export const useApp = () => useContext(Ctx);
