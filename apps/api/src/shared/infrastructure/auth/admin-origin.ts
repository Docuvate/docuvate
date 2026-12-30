// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * `DOCUVATE_ADMIN_ORIGIN`: the address of an administration that runs as an app of its own. When it
 * is set, administrators have their rights only there; at the address of the app they are members.
 * Without it both share one address.
 */
export function adminOrigin(): string | null {
  const value = process.env['DOCUVATE_ADMIN_ORIGIN']?.trim();
  if (!value) return null;
  const url = URL.canParse(value) ? new URL(value) : null;
  if (!url || !/^https?:$/.test(url.protocol) || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('DOCUVATE_ADMIN_ORIGIN must be an address such as https://admin.example.com');
  }
  return url.origin;
}

/** Compares host names only: nginx passes on the host without its port. */
export function mayAdministerAt(host: string | undefined): boolean {
  const origin = adminOrigin();
  if (!origin) return true;
  const called = `http://${host ?? ''}`;
  return URL.canParse(called) && new URL(called).hostname === new URL(origin).hostname;
}
