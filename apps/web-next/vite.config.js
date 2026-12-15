// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { defineConfig } from 'vite';

export default defineConfig({
  // Served next to the current app at /next/ until it replaces it (same origin, same session).
  base: process.env.WEB_NEXT_BASE ?? '/next/',
  server: {
    port: 5180,
    proxy: { '/api': { target: process.env.DOCUVATE_API_URL ?? 'http://localhost:3000', changeOrigin: true } },
  },
});
