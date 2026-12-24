// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Draws the formulas of /prism as one SVG file per language, so that the site ships no formula
 * renderer. The result is committed; run this after changing a formula:
 *
 *   npm install --prefix /tmp/mathjax mathjax-full@3.2.2
 *   node apps/site/scripts/render-prism-formulas.mjs /tmp/mathjax
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(join(resolve(process.argv[2] ?? '.'), 'package.json'));
const { mathjax } = require('mathjax-full/js/mathjax.js');
const { TeX } = require('mathjax-full/js/input/tex.js');
const { SVG } = require('mathjax-full/js/output/svg.js');
const { liteAdaptor } = require('mathjax-full/js/adaptors/liteAdaptor.js');
const { RegisterHTMLHandler } = require('mathjax-full/js/handlers/html.js');
const { AllPackages } = require('mathjax-full/js/input/tex/AllPackages.js');

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const document = mathjax.document('', {
  InputJax: new TeX({ packages: AllPackages }),
  OutputJax: new SVG({ fontCache: 'none' }),
});

const WORDS = {
  de: {
    kind: 'art',
    type: 'typ',
    left: 'links',
    above: 'oben',
    value: 'wert',
    answer: 'Antwort',
    open: 'offen',
    accept: String.raw`\ddot{\text{u}}\text{bernehmen}`,
    suggest: 'vorschlagen',
    or: 'oder',
    and: 'und',
    known: 'bekannt oder Beispiel da',
    otherwise: 'sonst',
    point: '{,}',
  },
  en: {
    kind: 'kind',
    type: 'type',
    left: 'left',
    above: 'above',
    value: 'value',
    answer: 'answer',
    open: 'open',
    accept: String.raw`\text{accept}`,
    suggest: 'suggest',
    or: 'or',
    and: 'and',
    known: 'familiar or example given',
    otherwise: 'otherwise',
    point: '.',
  },
};

const r = String.raw;
/** Every formula is a list of parts that may stand next to or below each other. */
const formulas = (w) => ({
  answers: [
    r`A_f=\{\,a_i\in A:\operatorname{${w.kind}}(a_i)\in K(\operatorname{${w.type}} f)\,\}\cup\{\varnothing\}`,
  ],
  hash: [
    r`\varphi(t)=\frac{c(t)}{\lVert c(t)\rVert_2}`,
    r`c_k(t)=\#\{\,g\in G_{3..5}(t):h(g)=k\,\}`,
  ],
  similarity: [
    r`s^{\text{${w.left}}}_i=\varphi(f)^{\!\top}Q\,C^{\top}\varphi(l_i)`,
    r`s^{\text{${w.above}}}_i=\varphi(f)^{\!\top}Q\,C^{\top}\varphi(o_i)`,
    r`s^{\text{${w.value}}}_i=\varphi(f)^{\!\top}Q_v V^{\top}\varphi(v_i)`,
    r`s^{\max}_i=\max\bigl(s^{\text{${w.left}}}_i,\,s^{\text{${w.above}}}_i\bigr)`,
  ],
  examples: [
    r`e_i=\max_{j}\max\bigl(\langle\varphi(l_i),\varphi(l_j)\rangle,\langle\varphi(o_i),\varphi(o_j)\rangle\bigr)`,
    r`r_i=\exp\bigl(-6\,\min_j\lVert \pi_i-\pi_j\rVert_2\bigr)`,
  ],
  network: [
    r`x_i=\bigl[(m_i-\mu)/\sigma\;;\;s_i\bigr]\in\mathbb{R}^{49}`,
    r`z_i=w^{\top}\max\bigl(0,\;W^{\top}x_i+b\bigr)`,
    r`z_\varnothing=u^{\top}n_f`,
  ],
  softmax: [
    r`p_i=\frac{e^{z_i}}{e^{z_\varnothing}+\sum_j e^{z_j}}`,
    r`p_\varnothing=\frac{e^{z_\varnothing}}{e^{z_\varnothing}+\sum_j e^{z_j}}`,
  ],
  calibration: [
    r`\hat c=\frac{1}{1+\exp\bigl(-(\alpha\,\operatorname{logit}p^{\star}+\beta)\bigr)}`,
    r`\alpha=0${w.point}966,\;\;\beta=0${w.point}042`,
  ],
  decision: [
    r`\text{${w.answer}}=\begin{cases}\text{${w.open}}&p_\varnothing\ge p^{\star}\ \text{${w.or}}\ \hat c<0${w.point}3\\[2pt]${w.accept}&\hat c\ge\tau\ \text{${w.and}}\ (f\ \text{${w.known}})\\[2pt]\text{${w.suggest}}&\text{${w.otherwise}}\end{cases}`,
  ],
});

const target = join(fileURLToPath(import.meta.url), '../../src/content/prism');
const sizes = {};
for (const [locale, words] of Object.entries(WORDS)) {
  const symbols = [];
  /** Outline of a glyph → its id; each is stored once per file. */
  const glyphs = new Map();
  sizes[locale] = {};
  for (const [name, parts] of Object.entries(formulas(words))) {
    sizes[locale][name] = parts.map((tex, i) => {
      const svg = adaptor.innerHTML(document.convert(tex, { display: true }));
      if (svg.includes('merror')) throw new Error(`${name}: ${tex}`);
      const [, width, height, viewBox, body] =
        /width="([\d.]+)ex" height="([\d.]+)ex"[^>]*viewBox="([^"]+)"[^>]*>(.*)<\/svg>/s.exec(svg);
      symbols.push(
        `<symbol id="${name}-${i}" viewBox="${viewBox}" overflow="visible">${body
          .replace(/ data-[\w-]+="[^"]*"/g, '')
          .replace(/(\d+\.\d{2})\d+/g, '$1')
          .replace(/<path d="([^"]+)"><\/path>/g, (_, d) => {
            if (!glyphs.has(d)) glyphs.set(d, `g${glyphs.size}`);
            return `<use href="#${glyphs.get(d)}"/>`;
          })}</symbol>`
      );
      // One ex as wide as in the text around it.
      return [width, height].map((ex) => Number((ex * 0.51).toFixed(2)));
    });
  }
  writeFileSync(
    join(target, `formulas.${locale}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg">\n<defs>\n${[...glyphs]
      .map(([d, id]) => `<path id="${id}" d="${d}"/>`)
      .join('\n')}\n</defs>\n${symbols.join('\n')}\n</svg>\n`
  );
}
writeFileSync(join(target, 'formula-sizes.json'), `${JSON.stringify(sizes, null, 2)}\n`);
