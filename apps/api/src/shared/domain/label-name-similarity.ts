// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
export function normalizeLabelKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Longer than any label name; comparing takes the product of both lengths. */
const MAX_COMPARED = 500;

function levenshtein(a: string, b: string): number {
  if (a.length > MAX_COMPARED || b.length > MAX_COMPARED) return Infinity;
  const m = a.length;
  const n = b.length;
  const dp = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) {
    dp[j] = j;
  }
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = tmp;
    }
  }
  return dp[n];
}

export function namesAreNearDuplicate(a: string, b: string): boolean {
  const na = normalizeLabelKey(a);
  const nb = normalizeLabelKey(b);
  if (!na || !nb) {
    return false;
  }
  if (na === nb) {
    return true;
  }
  if (na.includes(nb) || nb.includes(na)) {
    return Math.min(na.length, nb.length) >= 4;
  }
  const dist = levenshtein(na, nb);
  const maxLen = Math.max(na.length, nb.length);
  return maxLen > 0 && dist / maxLen <= 0.22;
}

/**
 * True for the same name in another spelling: case, umlauts, a plural or a typo. Compounds are names of
 * their own ("Rechnung" and "Eingangsrechnung"), and so are words that begin differently
 * ("Eingangsrechnung" and "Ausgangsrechnung").
 */
export function namesAreSpellingVariants(a: string, b: string): boolean {
  const na = normalizeLabelKey(a);
  const nb = normalizeLabelKey(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const longest = Math.max(na.length, nb.length);
  return na.startsWith(nb.slice(0, 1)) && levenshtein(na, nb) <= Math.min(2, longest * 0.22);
}
