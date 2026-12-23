// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Link } from 'react-router-dom';

import { useLocale } from '../context/LocaleContext';

export function NotFoundPage() {
  const { locale, localizePath } = useLocale();
  const de = locale === 'de';
  return (
    <div className="site-container schemas-page">
      <h1>{de ? 'Diese Seite gibt es nicht' : 'This page does not exist'}</h1>
      <p>
        <Link to={localizePath('/')}>{de ? 'Zur Startseite' : 'To the home page'}</Link>
      </p>
    </div>
  );
}
