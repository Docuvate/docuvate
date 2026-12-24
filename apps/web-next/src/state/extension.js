// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useEffect, useState } from 'react';

import { api } from '../api/client.js';
import { loadWebExtension } from '../extensions.js';
import { errorText } from '../i18n.js';
import { useApp } from './context.js';

/** The optional extension (null while there is none) and what its functions get. */
export function useExtension() {
  const { S, A } = useApp();
  const [extension, setExtension] = useState(null);
  useEffect(() => {
    loadWebExtension().then(setExtension);
  }, []);
  return [extension, { api, toast: A.toast, ask: A.ask, user: S.user, errorText }];
}
