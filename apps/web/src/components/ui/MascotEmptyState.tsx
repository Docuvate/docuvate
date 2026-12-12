// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ReactNode } from 'react';

import { buildErrorSceneSrcSet, errorSceneFallbackSrc } from '../errors/errorSceneImages';

interface MascotEmptyStateProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

/** Empty state with the Docuvate mascot: used where "nothing to do" is good news. */
export function MascotEmptyState({ title, description, actions }: MascotEmptyStateProps) {
  return (
    <div className="mascot-empty" data-testid="mascot-empty">
      <picture className="mascot-empty-picture">
        <source
          type="image/avif"
          srcSet={buildErrorSceneSrcSet('unexpected', 'avif')}
          sizes="8rem"
        />
        <source
          type="image/webp"
          srcSet={buildErrorSceneSrcSet('unexpected', 'webp')}
          sizes="8rem"
        />
        <img
          src={errorSceneFallbackSrc('unexpected')}
          alt=""
          width={128}
          height={128}
          decoding="async"
        />
      </picture>
      <h3 className="mascot-empty-title">{title}</h3>
      {description ? <p className="mascot-empty-text">{description}</p> : null}
      {actions ? <div className="mascot-empty-actions">{actions}</div> : null}
    </div>
  );
}
