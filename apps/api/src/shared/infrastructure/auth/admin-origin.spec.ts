// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterEach, describe, expect, it, vi } from 'vitest';

import { adminOrigin, mayAdministerAt } from './admin-origin.js';

afterEach(() => vi.unstubAllEnvs());

describe('address of the administration', () => {
  it.each([undefined, '', ' '])('is the address of the app when not set (%j)', (value) => {
    vi.stubEnv('DOCUVATE_ADMIN_ORIGIN', value);
    expect(adminOrigin()).toBeNull();
    expect(mayAdministerAt('app.example.com')).toBe(true);
    expect(mayAdministerAt(undefined)).toBe(true);
  });

  it('is the only place with administrator rights when set', () => {
    vi.stubEnv('DOCUVATE_ADMIN_ORIGIN', 'https://admin.example.com/');
    expect(adminOrigin()).toBe('https://admin.example.com');
    expect(mayAdministerAt('admin.example.com')).toBe(true);
    expect(mayAdministerAt('Admin.Example.com:8443')).toBe(true);
    for (const host of ['app.example.com', 'admin.example.com.evil.test', 'x@app.example.com', ''])
      expect(mayAdministerAt(host)).toBe(false);
    expect(mayAdministerAt(undefined)).toBe(false);
  });

  it.each(['admin.example.com', 'ftp://admin.example.com', 'https://example.com/admin'])(
    'refuses %s',
    (value) => {
      vi.stubEnv('DOCUVATE_ADMIN_ORIGIN', value);
      expect(() => adminOrigin()).toThrow('DOCUVATE_ADMIN_ORIGIN');
    }
  );
});
