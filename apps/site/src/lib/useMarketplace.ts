// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  AUTOMATION_TEMPLATES,
  BUILTIN_LABEL_SETS,
  BUILTIN_SCHEMA_CATALOG,
  MARKETPLACE_CATEGORIES,
  localizeAutomation,
  localizeLabelSet,
  localizeSchema,
  type PublicMarketplaceDto,
} from '@docuvate/contracts';
import { useEffect, useMemo, useState } from 'react';

import { useLocale } from '../context/LocaleContext';

const MARKETPLACE_URL =
  (import.meta.env.VITE_MARKETPLACE_URL as string | undefined) ??
  'https://app.docuvate.de/api/v1/public/marketplace';

/** What ships with Docuvate: for the prerendered pages, and when the app cannot be reached. */
const SHIPPED: PublicMarketplaceDto = {
  categories: [...MARKETPLACE_CATEGORIES],
  schemas: BUILTIN_SCHEMA_CATALOG.map((e) => ({ ...e, source: 'builtin' })),
  labelSets: BUILTIN_LABEL_SETS.map((e) => ({ ...e, source: 'builtin' })),
  automations: [...AUTOMATION_TEMPLATES],
};

let live: Promise<PublicMarketplaceDto | null> | null = null;

async function load(): Promise<PublicMarketplaceDto | null> {
  try {
    const res = await fetch(MARKETPLACE_URL, {
      credentials: 'omit',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const m = (await res.json()) as Partial<PublicMarketplaceDto>;
    const complete = [m.categories, m.schemas, m.labelSets, m.automations].every(Array.isArray);
    return complete ? (m as PublicMarketplaceDto) : null;
  } catch {
    return null;
  }
}

/**
 * The marketplace of app.docuvate.de in the language of the page. `original` holds the entries as they
 * are called in the app; `settled` tells that no further entries will arrive.
 */
export function useMarketplace(): {
  market: PublicMarketplaceDto;
  original: PublicMarketplaceDto;
  settled: boolean;
} {
  const locale = useLocale().locale === 'en' ? 'en' : 'de';
  const [state, setState] = useState({ market: SHIPPED, settled: false });
  useEffect(() => {
    let on = true;
    live ??= load();
    void live.then((m) => {
      if (!m) live = null;
      if (on) setState({ market: m ?? SHIPPED, settled: true });
    });
    return () => {
      on = false;
    };
  }, []);
  const { market: original, settled } = state;
  const market = useMemo(
    () => ({
      ...original,
      schemas: original.schemas.map((e) => localizeSchema(e, locale)),
      labelSets: original.labelSets.map((e) => localizeLabelSet(e, locale)),
      automations: original.automations.map((e) => localizeAutomation(e, locale)),
    }),
    [original, locale]
  );
  return { market, original, settled };
}
