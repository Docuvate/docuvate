import { execSync } from 'node:child_process';
import { dirname } from 'node:path';
import { defineConfig, searchForWorkspaceRoot } from 'vite';
import react from '@vitejs/plugin-react';

import { NO_WEB_EXTENSION, resolveWebExtensionEntry, SHARED_WEB_PACKAGES } from './vite.extension';

const apiProxy = {
  '/api/auth': {
    target: 'http://localhost:3001',
    changeOrigin: true,
  },
  '/api': {
    target: 'http://localhost:3001',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api/, ''),
  },
};

function resolveBuildSha(): string {
  if (process.env.DOCUVATE_BUILD_SHA?.trim()) {
    return process.env.DOCUVATE_BUILD_SHA.trim();
  }
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'dev';
  }
}

const webExtensionEntry = resolveWebExtensionEntry();

export default defineConfig({
  // The classic app is served under /classic/ while web-next owns /; dev and tests keep /.
  base: process.env.DOCUVATE_WEB_BASE ?? '/',
  plugins: [react()],
  resolve: {
    alias: { '@docuvate/web-extension': webExtensionEntry },
    dedupe: SHARED_WEB_PACKAGES,
  },
  define: {
    __DOCUVATE_BUILD_SHA__: JSON.stringify(resolveBuildSha()),
  },
  server: {
    port: 5173,
    proxy: apiProxy,
    fs: {
      allow:
        webExtensionEntry === NO_WEB_EXTENSION
          ? [searchForWorkspaceRoot(process.cwd())]
          : [searchForWorkspaceRoot(process.cwd()), dirname(webExtensionEntry)],
    },
  },
  preview: {
    port: 5174,
    proxy: apiProxy,
  },
});
