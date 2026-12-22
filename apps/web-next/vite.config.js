// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { defineConfig } from 'vite';

const api = process.env.DOCUVATE_API_URL ?? 'http://localhost:3001';

export default defineConfig({
  // Served at / of the web image; the classic app lives under /classic/ during the switch.
  base: process.env.WEB_NEXT_BASE ?? '/',
  server: {
    port: 5180,
    // Same mapping as nginx: /api/auth as it is, everything else without the /api prefix.
    proxy: {
      '/api/auth': { target: api },
      '/api': { target: api, rewrite: (path) => path.replace(/^\/api/, '') },
    },
  },
});
