// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { apiBaseUrl } from './apiBaseUrl';
import { isRecord, notifyApiRequestSucceeded, throwApiRequestError } from './apiErrors';

const baseURL = apiBaseUrl();

export function apiClientBaseUrl(): string {
  return baseURL;
}

export async function apiRequest<T>(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<T> {
  const { timeoutMs, ...fetchInit } = init ?? {};
  const headers = new Headers(fetchInit.headers);
  if (fetchInit.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const signal =
    timeoutMs != null && timeoutMs > 0 ? AbortSignal.timeout(timeoutMs) : fetchInit.signal;
  const response = await fetch(`${baseURL}${path}`, {
    ...fetchInit,
    credentials: 'include',
    headers,
    signal,
  });
  if (!response.ok) {
    const bodyUnknown: unknown = await response.json().catch(() => ({}));
    const body = isRecord(bodyUnknown) ? bodyUnknown : {};
    throwApiRequestError(response.status, body, response.headers.get('x-request-id'));
  }
  notifyApiRequestSucceeded();
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

export async function apiRequestNoContent(
  path: string,
  init?: RequestInit & { timeoutMs?: number }
): Promise<void> {
  const { timeoutMs, ...fetchInit } = init ?? {};
  const headers = new Headers(fetchInit.headers);
  if (fetchInit.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const signal =
    timeoutMs != null && timeoutMs > 0 ? AbortSignal.timeout(timeoutMs) : fetchInit.signal;
  const response = await fetch(`${baseURL}${path}`, {
    ...fetchInit,
    credentials: 'include',
    headers,
    signal,
  });
  if (!response.ok) {
    const bodyUnknown: unknown = await response.json().catch(() => ({}));
    const body = isRecord(bodyUnknown) ? bodyUnknown : {};
    throwApiRequestError(response.status, body, response.headers.get('x-request-id'));
  }
  notifyApiRequestSucceeded();
}

export function apiQueryString(params: Record<string, string | undefined>): string {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') q.set(key, value);
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}
