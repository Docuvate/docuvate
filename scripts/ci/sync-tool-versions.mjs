#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Dependabot only edits `FROM` lines. Carry a newer Node or Python image tag into .tool-versions
 * and every other place check-tool-versions.mjs compares with it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadToolVersions, TOOL_VERSIONS_ROOT } from './tool-versions.mjs';

const RUNTIMES = [
  {
    tool: 'nodejs',
    image: 'node',
    suffix: 'alpine',
    dockerfiles: ['apps/api/Dockerfile', 'apps/web-next/Dockerfile', 'apps/site/Dockerfile'],
    pins: (from, to) => [
      ['package.json', `"node": ">=${from}"`, `"node": ">=${to}"`],
      ['README.md', `badge/node-${from}-`, `badge/node-${to}-`],
      ['README.md', `alt="Node ${from}"`, `alt="Node ${to}"`],
    ],
  },
  {
    tool: 'python',
    image: 'python',
    suffix: 'slim',
    dockerfiles: ['apps/worker/Dockerfile'],
    pins: (from, to) => [
      ['README.md', `badge/python-${from}-`, `badge/python-${to}-`],
      ['README.md', `alt="Python ${from}"`, `alt="Python ${to}"`],
    ],
  },
];

/** @param {string} a @param {string} b */
function compareVersions(a, b) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

/**
 * @param {string} root
 * @returns {string[]} one line per runtime that moved
 */
export function syncToolVersions(root = TOOL_VERSIONS_ROOT) {
  const pinned = loadToolVersions(root).asdf;
  const moved = [];
  for (const { tool, image, suffix, dockerfiles, pins } of RUNTIMES) {
    const from = pinned[tool];
    const fromLine = new RegExp(`^(FROM ${image}:)(\\d+\\.\\d+\\.\\d+)(?=-${suffix}\\b)`, 'gm');
    const found = dockerfiles.flatMap((rel) =>
      [...readFileSync(resolve(root, rel), 'utf8').matchAll(fromLine)].map((m) => m[2])
    );
    const to = [from, ...found].sort(compareVersions).at(-1);
    if (to === from) {
      continue;
    }
    for (const rel of dockerfiles) {
      edit(root, rel, (text) => text.replace(fromLine, `$1${to}`));
    }
    for (const [rel, before, after] of [
      ['.tool-versions', `${tool} ${from}`, `${tool} ${to}`],
      [
        'scripts/ci/pull-dockerfile-base-images.sh',
        `${image}:${from}-${suffix}`,
        `${image}:${to}-${suffix}`,
      ],
      ...pins(from, to),
    ]) {
      edit(root, rel, (text) => {
        if (!text.includes(before)) {
          throw new Error(`${rel}: expected "${before}"`);
        }
        return text.replaceAll(before, after);
      });
    }
    moved.push(`${tool} ${from} -> ${to}`);
  }
  return moved;
}

/** @param {string} root @param {string} rel @param {(text: string) => string} change */
function edit(root, rel, change) {
  const path = resolve(root, rel);
  writeFileSync(path, change(readFileSync(path, 'utf8')));
}

if (import.meta.main) {
  console.log(syncToolVersions().join('\n') || 'Runtime pins already match.');
}
