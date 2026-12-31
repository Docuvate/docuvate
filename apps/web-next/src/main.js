// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Entry point. */
import './lib/boot.js';
import './styles.js';

import { createRoot } from 'react-dom/client';

import { Root } from './app.js';
import { CrashBoundary } from './components/crash.js';
import { html } from './lib/html.js';

{
  const boot = document.getElementById('boot');
  try {
    createRoot(document.getElementById('root')).render(
      html`<${CrashBoundary}><${Root} /></${CrashBoundary}>`
    );
    if (boot) boot.remove();
  } catch (err) {
    if (boot) boot.textContent = 'Docuvate konnte nicht starten: ' + err.message;
  }
}
