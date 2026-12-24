// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { docuvateThemeAttribute } from '@docuvate/tokens';
import { CodeBlock } from '@docuvate/web-next/src/components/codeBlock.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { DocsContext, Story } from '@storybook/addon-docs/blocks';
import { useContext, useEffect, useState } from 'react';
import { STORY_ARGS_UPDATED, UPDATE_STORY_ARGS } from 'storybook/internal/core-events';
import { SNIPPET_RENDERED } from 'storybook/internal/docs-tools';

import catalog from '../catalog.json';
import { highlight } from '../highlight.js';
import { embedded, useGlobals } from './globals.js';
import { readable } from './snippet.js';

const PAGES = catalog.flatMap((group) => group.pages);
const TEXTS = import.meta.glob('../texts/*.mdx', { eager: true, import: 'default' });

// Plain elements in place of Storybook's, which need its own theme.
const PLAIN = Object.fromEntries(['a', 'code', 'h2', 'h3'].map((tag) => [tag, tag]));
const LANGUAGES = { bash: ['shell', 'Terminal'], json: ['json', 'JSON'] };

/** The code block of the app, coloured. */
function Code({ code, language, ...rest }) {
  const { locale } = useGlobals();
  const [done, setDone] = useState({});
  useEffect(() => {
    let current = true;
    highlight(code, language).then((lines) => current && setDone({ code, lines }));
    return () => {
      current = false;
    };
  }, [code, language]);
  return html`<${CodeBlock}
    code=${code}
    lines=${done.code === code ? done.lines : undefined}
    locale=${locale}
    ...${rest}
  />`;
}

/** A code fence in one of the texts. */
function Fence({ children }) {
  const { className, children: text } = children.props;
  const [language, name] = LANGUAGES[className.replace('language-', '')];
  const code = text.trimEnd();
  return html`<div class="doc-fence">
    <${Code}
      code=${code}
      language=${language}
      name=${name}
      command=${language === 'shell' && !code.includes('\n')}
    />
  </div>`;
}

const UI = {
  de: {
    properties: 'Eigenschaften',
    name: 'Name',
    meaning: 'Bedeutung',
    value: 'Wert',
    code: 'Code',
    standard: 'Standard',
  },
  en: {
    properties: 'Properties',
    name: 'Name',
    meaning: 'Meaning',
    value: 'Value',
    code: 'Code',
    standard: 'default',
  },
};

const COMPONENTS = { ...PLAIN, pre: Fence };

/** Frame of every documentation page, in place of Storybook's own. */
export function DocsFrame({ context, children }) {
  const { theme, locale } = useGlobals();
  useEffect(() => {
    document.documentElement.setAttribute(docuvateThemeAttribute, theme);
    document.documentElement.lang = locale;
  }, [theme, locale]);
  return html`<${DocsContext.Provider} value=${context}><main class="doc">${children}</main></${DocsContext.Provider}>`;
}

/** The code of a story as it was last drawn. */
function useSnippet(channel, id) {
  const [code, set] = useState('');
  useEffect(() => {
    const take = (event) => event.id === id && set(event.source);
    channel.on(SNIPPET_RENDERED, take);
    return () => channel.off(SNIPPET_RENDERED, take);
  }, [channel, id]);
  return code;
}

function Example({ story, ui, globals, channel }) {
  const source = useSnippet(channel, story.id);
  const [name, note] = story.parameters.text[globals.locale];
  const samples = story.parameters.samples?.[globals.locale];
  const code =
    source && readable(source, { ...samples, ...definedOf(story.initialArgs) }, globals.locale);
  // Dialogs and menus cover the page, so they get a page of their own.
  const { inline, height } = story.parameters.docs.story ?? {};
  const address = new URLSearchParams({
    id: story.id,
    viewMode: 'story',
    example: '1',
    globals: `theme:${globals.theme};locale:${globals.locale}`,
  });
  return html`<section class="doc-example">
    <h2>${name}</h2>
    ${note && html`<p>${note}</p>`}
    <div class="doc-canvas">
      ${
        inline === false
          ? html`<iframe
              key=${address}
              title=${name}
              src=${`iframe.html?${address}`}
              style=${{ height }}
              loading="lazy"
            />`
          : html`<${Story} of=${story.moduleExport} />`
      }
    </div>
    ${
      code &&
      html`<div class="doc-code">
        <${Code} code=${code} language="template" name=${ui.code} collapsed />
      </div>`
    }
  </section>`;
}

/** Changes the properties of the first example. */
function Properties({ story, ui, globals, channel }) {
  const [args, setArgs] = useState(story.initialArgs);
  useEffect(() => {
    const take = (event) => event.storyId === story.id && setArgs(event.args);
    channel.on(STORY_ARGS_UPDATED, take);
    return () => channel.off(STORY_ARGS_UPDATED, take);
  }, [channel, story.id]);
  const shown = { ...story.parameters.samples?.[globals.locale], ...definedOf(args) };
  const change = (name, value) => {
    setArgs((now) => ({ ...now, [name]: value }));
    channel.emit(UPDATE_STORY_ARGS, { storyId: story.id, updatedArgs: { [name]: value } });
  };
  const rows = Object.values(story.argTypes).filter((type) => type.text);

  const control = ({ name, options, control: { type } }) => {
    if (type === 'boolean')
      return html`<input
        type="checkbox"
        aria-label=${name}
        checked=${!!shown[name]}
        onChange=${(e) => change(name, e.target.checked)}
      />`;
    if (options)
      return html`<select
        aria-label=${name}
        value=${shown[name]}
        onChange=${(e) => change(name, e.target.value)}
      >
        ${options.map((o) => html`<option key=${o} value=${o}>${o || ui.standard}</option>`)}
      </select>`;
    return html`<input
      type="text"
      aria-label=${name}
      value=${shown[name] ?? ''}
      onChange=${(e) => change(name, e.target.value)}
    />`;
  };

  if (!rows.length) return null;
  return html`<section>
    <h2>${ui.properties}</h2>
    <div class="doc-scroll">
      <table class="doc-props">
        <thead>
          <tr>
            <th scope="col">${ui.name}</th>
            <th scope="col">${ui.meaning}</th>
            <th scope="col">${ui.value}</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(
            (type) =>
              html`<tr key=${type.name}>
                <td><code>${type.name}</code></td>
                <td>${type.text[globals.locale]}</td>
                <td class="ui">${control(type)}</td>
              </tr>`
          )}
        </tbody>
      </table>
    </div>
  </section>`;
}

/** The arguments that were set; the others take their example text in the chosen language. */
export const definedOf = (args) =>
  Object.fromEntries(Object.entries(args).filter(([, value]) => value !== undefined));

/** A documentation page: text from texts/, then every story of the component. */
export function Page({ title }) {
  const context = useContext(DocsContext);
  const globals = useGlobals();
  const stories = title ? [] : context.componentStories();
  const id = (title ?? stories[0].title).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const page = PAGES.find((p) => p.id === id);
  if (!page) throw new Error(`catalog.json has no page "${id}"`);
  const Text = TEXTS[`../texts/${page.slug}.${globals.locale}.mdx`];
  const shared = { globals, ui: UI[globals.locale], channel: context.channel };

  return html`
    ${
      !embedded &&
      html`<header>
        <h1>${page[globals.locale].title}</h1>
        <p class="doc-lead">${page[globals.locale].lead}</p>
      </header>`
    }
    <${Text} components=${COMPONENTS} />
    ${stories.map(
      (story, i) =>
        html`<${Example} key=${story.id} story=${story} ...${shared} />${
            i === 0 && html`<${Properties} key="properties" story=${story} ...${shared} />`
          }`
    )}
  `;
}
