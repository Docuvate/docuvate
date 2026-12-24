// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Entry point. */
// Self-hosted fonts (no request to Google; allows a strict Content-Security-Policy).
import './lib/boot.js';
import '@fontsource-variable/inter/wght.css';
import '@docuvate/tokens/css';
import './components/select.css';
import './styles.css';
import './components/controls.css';
import './ui.css';
import './components/codeBlock.css';
import './setup.css';

import { createRoot } from 'react-dom/client';

import { CrashBoundary, Root } from './app.js';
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
