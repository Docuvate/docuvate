// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { defineConfig } from 'vite';

export default defineConfig({
  // Served at / of the web image; the classic app lives under /classic/ during the switch.
  base: process.env.WEB_NEXT_BASE ?? '/',
  server: {
    port: 5180,
    proxy: { '/api': { target: process.env.DOCUVATE_API_URL ?? 'http://localhost:3000', changeOrigin: true } },
  },
});
