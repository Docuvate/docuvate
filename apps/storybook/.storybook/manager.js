// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { themeCatalog } from '@docuvate/tokens';
import { addons } from 'storybook/manager-api';

import { frameTheme } from './frameTheme.js';

const scheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
addons.setConfig({ theme: frameTheme(themeCatalog.find((t) => t.id === scheme)) });
