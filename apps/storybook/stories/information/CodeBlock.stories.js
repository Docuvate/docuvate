// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { CodeBlock } from '@docuvate/web-next/src/components/codeBlock.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { expect, spyOn, waitFor } from 'storybook/test';

import { words } from '../../.storybook/globals.js';
import { highlight } from '../../highlight.js';

const EXAMPLE = `import { DocuvateClient } from '@docuvate/sdk';

const client = new DocuvateClient({ apiKey: process.env.DOCUVATE_API_KEY });
const { data } = await client.api.listDocuments({ query: { status: 'ready' } });`;
const BACKUP = `docker compose stop api worker web sftp-ingest
docker run --rm -v docuvate_miniodata:/data:ro -v "$PWD":/backup alpine tar czf /backup/documents.tgz -C /data .
docker compose up -d`;

export default {
  title: 'Information/Code block',
  parameters: {
    controls: { disable: false },
    samples: { de: { locale: 'de' }, en: { locale: 'en' } },
  },
  loaders: [
    async ({ args, parameters }) => ({ lines: await highlight(args.code, parameters.language) }),
  ],
  render: (args, { loaded }) => html`<${CodeBlock} ...${args} lines=${loaded.lines} />`,
  argTypes: {
    name: { control: 'text', text: { de: 'Datei oder „Terminal“', en: 'File, or “Terminal”' } },
    command: {
      control: 'boolean',
      text: { de: 'Ein Befehl ohne Kopfzeile', en: 'One command without a head' },
    },
    collapsed: { control: false, text: { de: 'Beginnt zugeklappt', en: 'Starts closed' } },
    lines: {
      control: false,
      text: {
        de: 'Eingefärbte Teile jeder Zeile aus highlight.js, sonst einfarbig',
        en: 'Coloured parts of every line from highlight.js, otherwise plain',
      },
    },
  },
};

const button = (canvas, globals, de, en) =>
  canvas.getByRole('button', { name: words({ globals })(de, en) });

export const File = {
  parameters: { language: 'typescript', text: { de: ['Datei'], en: ['File'] } },
  args: { code: EXAMPLE, name: 'src/docuvate.ts' },
  play: async ({ canvas, userEvent, globals }) => {
    const write = spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await userEvent.click(button(canvas, globals, 'Kopieren', 'Copy'));
    await expect(write).toHaveBeenCalledWith(EXAMPLE);
    await waitFor(() => expect(button(canvas, globals, 'Kopiert', 'Copied')).toBeVisible());
  },
};

export const Command = {
  parameters: {
    language: 'shell',
    text: {
      de: ['Befehl', 'Verbietet der Browser das Kopieren, ist der Befehl danach markiert.'],
      en: ['Command', 'If the browser refuses to copy, the command is selected afterwards.'],
    },
  },
  args: { code: 'bash scripts/quickstart.sh', command: true },
  play: async ({ canvas, userEvent, globals, args }) => {
    spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await userEvent.click(button(canvas, globals, 'Kopieren', 'Copy'));
    await waitFor(() => expect(String(getSelection()).trim()).toBe(args.code));
    await expect(button(canvas, globals, 'Markiert', 'Selected')).toBeVisible();
  },
};

export const LongLines = {
  parameters: { language: 'shell', text: { de: ['Lange Zeilen'], en: ['Long lines'] } },
  args: { code: BACKUP, name: 'Terminal' },
  decorators: [(Story) => html`<div style=${{ maxWidth: '560px' }}><${Story} /></div>`],
  play: async ({ canvas, userEvent, globals }) => {
    const wrap = await canvas.findByRole('button', {
      name: words({ globals })('Zeilen umbrechen', 'Wrap lines'),
    });
    const code = canvas.getByRole('region', { name: 'Terminal' });
    await userEvent.click(wrap);
    await expect(wrap).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(code.scrollWidth).toBe(code.clientWidth));
    await userEvent.click(wrap);
    await waitFor(() => expect(code.scrollWidth).toBeGreaterThan(code.clientWidth));
  },
};

export const Collapsed = {
  parameters: {
    language: 'typescript',
    text: {
      de: ['Zugeklappt', 'Kopieren geht auch, ohne den Code zu öffnen.'],
      en: ['Collapsed', 'Copying works without opening the code.'],
    },
  },
  args: { code: EXAMPLE, name: 'Code', collapsed: true },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('button', { name: 'Code' });
    const code = canvas.getByText('listDocuments');
    await expect(code).not.toBeVisible();
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(code).toBeVisible();
  },
};
