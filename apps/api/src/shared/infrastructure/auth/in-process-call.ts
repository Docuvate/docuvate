// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomBytes, timingSafeEqual } from 'node:crypto';

const HEADER = 'x-docuvate-in-process';
/** Known to this process only, so no request from outside can carry it. */
const secret = randomBytes(32);

/** Marks a call the MCP endpoint makes to the REST API inside the process. */
export function inProcessHeader(): Record<string, string> {
  return { [HEADER]: secret.toString('hex') };
}

export function isInProcessCall(headers: Record<string, string | string[] | undefined>): boolean {
  const value = headers[HEADER];
  if (typeof value !== 'string') return false;
  const given = Buffer.from(value, 'hex');
  return given.length === secret.length && timingSafeEqual(given, secret);
}
