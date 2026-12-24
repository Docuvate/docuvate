// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import remarkGfm from 'remark-gfm';

/** @type {import('@storybook/react-vite').StorybookConfig} */
export default {
  framework: '@storybook/react-vite',
  stories: ['../stories/**/*.mdx', '../stories/**/*.stories.js'],
  addons: [
    {
      name: '@storybook/addon-docs',
      // Tables in the documentation pages.
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
    '@storybook/addon-a11y',
    '@storybook/addon-themes',
  ],
  storySorts: [
    {
      order: [
        'Overview',
        ['Introduction', 'Design language', 'Voice and tone', 'Accessibility', 'Themes'],
        'Foundations',
        ['Colour', 'Typography', 'Space, shape and motion', 'Icons', 'Theme comparison'],
        'Forms',
        'Information',
        'Overlays',
        'Layout',
        'Patterns',
      ],
    },
  ],
  // The app's own images, such as the mascot.
  staticDirs: ['../../web-next/public'],
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  // Components are plain JavaScript with htm; their arguments are described in the stories.
  typescript: { reactDocgen: false },
};
