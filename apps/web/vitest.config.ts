import { defineConfig } from 'vitest/config';

import { NO_WEB_EXTENSION } from './vite.extension';

export default defineConfig({
  resolve: {
    alias: { '@docuvate/web-extension': NO_WEB_EXTENSION },
  },
  test: {
    environment: 'node',
    // CI runners OOM with default tinypool parallelism on jsdom suites.
    pool: 'forks',
    poolOptions: {
      forks: {
        singleFork: process.env.CI === 'true',
      },
    },
    include: ['src/**/*.spec.ts', 'src/**/*.spec.tsx'],
    environmentMatchGlobs: [['src/**/*.spec.tsx', 'jsdom']],
    coverage: {
      provider: 'v8',
      reportsDirectory: './coverage',
      reporter: ['text-summary', 'json-summary', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.spec.ts', 'src/**/*.spec.tsx', 'src/main.tsx'],
    },
  },
});
