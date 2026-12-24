// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/** The three strokes of the Docuvate mark, set as a prism. Files: docs/assets/logo/prism-*.svg. */
export function PrismLogo() {
  return (
    <p className="prism-logo">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M21.5 6 14 19 6 33M28 8l7 12 7.5 13.5M8 40.5l16 .5 14 2" />
      </svg>
      <span>
        Docuvate <span className="prism-logo-name">Prism</span>
      </span>
    </p>
  );
}
