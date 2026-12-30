// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Builds an automation: Wenn (events, conditions), Dann (actions), Frage (text and answers in two
 * languages), Parameter. */
import {
  AUTOMATION_LIMITS,
  AUTOMATION_OPERATORS_BY_TYPE,
  automationActionFields,
  automationActionValueType,
  automationOperatorNeedsValue,
  automationPlaceholders,
  automationProblem,
  automationSubjectType,
  fillAutomationText,
  isAutomationExtensionId,
} from '@docuvate/contracts';
import { Fragment, useMemo, useRef, useState } from 'react';

import { Btn, IconBtn, Menu, Seg, Switch } from '../components/kit.js';
import { Select } from '../components/select.js';
import { uid } from '../lib/format.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { currencyOf, parseNumber, plural, showMoney } from '../lib/values.js';
import {
  ROLES,
  VALUE_TYPES,
  actionsOf,
  eventsOf,
  factsOf,
  matching,
  operatorName,
  subjects,
} from '../state/automationText.js';
import { useApp } from '../state/context.js';
import { folderPath, folderTree, isRead, schemaOf } from '../state/model.js';

const isParameter = (v) => typeof v === 'string' && v.startsWith('p:');
const isBlank = (v) => v === null || v === undefined || v === '';
const LANGUAGES = [
  ['de', 'Deutsch'],
  ['en', 'English'],
];
/* Lists that can be extended somewhere else in the app. */
const MORE = {
  connector: ['connectors', 'Konnektor verbinden …'],
  agent: ['agents', 'Agenten verbinden …'],
};

/** One value: fixed, or taken from a parameter of the same type when the automation has one. */
export function Value({ type, value, set, def, label }) {
  const { S } = useApp();
  const shown =
    isParameter(value) || isBlank(value)
      ? ''
      : type === 'currency'
        ? showMoney(value.amount, value.currency)
        : String(value).replace('.', type === 'number' ? ',' : '.');
  const [text, setText] = useState(shown);
  const [error, setError] = useState(null);
  const parameters = (def?.parameters ?? []).filter((p) => p.type === type && p.name.trim());
  const group = parameters.length > 0 && {
    group: 'Parameter',
    options: parameters.map((p) => ['p:' + p.id, `{${p.name}}`]),
  };
  const refs = S.references;
  const options = {
    schema: () => refs.schemas.map((x) => [x.id, x.name]),
    folder: () => folderTree(S).map((x) => [x.id, folderPath(S, x.id)]),
    label: () => refs.labels.map((x) => [x.id, x.name]),
    connector: () => refs.connectors.map((x) => [x.id, x.name]),
    agent: () => refs.agents.map((x) => [x.id, x.name]),
  }[type]?.();
  if (options) {
    return html`<${Select}
      aria-label=${label}
      value=${value}
      placeholder=${VALUE_TYPES[type] + ' wählen …'}
      set=${(v) => (v === '+' ? nav(MORE[type][0]) : set(v))}
      options=${[group, ...options, MORE[type] && ['+', MORE[type][1]]]}
    />`;
  }
  const save = () => {
    const t = text.trim();
    if (!t) {
      setError(null);
      if (!isBlank(value)) set(null);
      return;
    }
    if (type === 'text') {
      if (t !== value) set(t);
      return;
    }
    const n = parseNumber(t);
    if (n === null) {
      setError(
        type === 'currency' ? 'Das ist kein Betrag. Beispiel: 250 €' : 'Bitte eine Zahl eingeben.'
      );
      return;
    }
    const next =
      type === 'currency' ? { amount: n, currency: currencyOf(t) ?? value?.currency ?? 'EUR' } : n;
    setError(null);
    if (JSON.stringify(next) !== JSON.stringify(value)) set(next);
  };
  return html`<span class="val"
    >${
      parameters.length
        ? html`<${Select}
            aria-label=${label + ': Herkunft'}
            value=${isParameter(value) ? value : ''}
            set=${(v) => {
              setText('');
              set(v || null);
            }}
            options=${[['', 'Fester Wert'], group]}
          />`
        : null
    }${
      isParameter(value)
        ? null
        : html`<input
            aria-label=${label}
            aria-invalid=${!!error}
            inputmode=${type === 'number' ? 'decimal' : undefined}
            maxlength="120"
            placeholder=${{ number: 'Zahl', currency: 'z. B. 250 €', text: 'Text' }[type]}
            value=${text}
            onChange=${(e) => {
              setText(e.target.value);
              setError(null);
            }}
            onBlur=${save}
            onKeyDown=${(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              save();
            }}
          />`
    }${error ? html`<small class="err" role="alert">${error}</small>` : null}</span
  >`;
}

const grouped = (list) =>
  [...new Set(list.map((x) => x.group ?? ''))].map((group) => ({
    group,
    options: list.filter((x) => (x.group ?? '') === group).map((x) => [x.id, x.name]),
  }));
const Card = ({ icon, title, text, children }) =>
  html`<section class="box bld" aria-label=${title}>
    <header>
      <span class="ic"><${Icon} n=${icon} s=${18} /></span>
      <div>
        <h2>${title}</h2>
        <p>${text}</p>
      </div>
    </header>
    ${children}
  </section>`;

const patchAt = (list, i, p) => list.map((x, k) => (k === i ? { ...x, ...p } : x));
const without = (list, i) => list.filter((_, k) => k !== i);
const valueTypeOf = (type) => (type === 'date' ? 'number' : type);

/** Action of a step or answer: what to do, with what, and for answers also deciding things. */
function Action({ x, def, set, answer, label }) {
  const { S } = useApp();
  const type = automationActionValueType(x.id, S.references);
  return html`<${Select}
      aria-label=${label + ': Aktion'}
      value=${x.id}
      set=${(id) =>
        set({
          id,
          value: null,
          payload: id === 'send' ? 'file' : undefined,
          order: id === 'agent' ? '' : undefined,
          options: undefined,
          ...(answer ? { field: null } : {}),
        })}
      options=${actionsOf(S.references, def, answer)}
    />
    ${type ? html`<${Value} key=${x.id + JSON.stringify(x.value)} type=${type} value=${x.value} def=${def} label=${label + ': Ziel'} set=${(value) => set({ value })} />` : null}
    ${automationActionFields(x.id, S.references).map(
      (f) =>
        html`<${Select}
          key=${f.key}
          aria-label=${`${label}: ${f.name}`}
          value=${x.options?.[f.key] ?? ''}
          placeholder=${f.name + ' …'}
          set=${(v) => set({ options: { ...x.options, [f.key]: v } })}
          options=${[!f.required && { id: '', name: 'keine' }, ...f.options].filter(Boolean).map((o) => [o.id, `${f.name}: ${o.name}`])}
        />`
    )}
    ${x.id === 'agent' ? html`<input class="ord" aria-label=${label + ': Auftrag'} maxlength=${AUTOMATION_LIMITS.textMax} placeholder="Auftrag, z. B. Prüfe „{Dokument}“ auf Auffälligkeiten." value=${x.order ?? ''} onChange=${(e) => set({ order: e.target.value })} />` : null}
    ${
      x.id === 'send'
        ? html`<${Select}
            aria-label=${label + ': Inhalt'}
            value=${x.payload ?? 'file'}
            set=${(payload) => set({ payload })}
            options=${[
              ['file', 'Originaldatei'],
              ['csv', 'Daten als CSV'],
            ]}
          />`
        : null
    }
    ${
      x.id === 'confirm'
        ? html`<${Select}
            aria-label=${label + ': Feld'}
            value=${x.field}
            placeholder="Feld wählen …"
            set=${(field) => set({ field })}
            options=${grouped(subjects(S.references).filter((s) => s.group))}
          />`
        : null
    }`;
}

export function Builder({ def, set }) {
  const { S, A } = useApp();
  const refs = S.references;
  const events = eventsOf(refs);
  // Which documents an event of an extension concerns is known to the API only.
  const onlyApiKnows = def.events.some((e) => isAutomationExtensionId(e.id));
  const [lang, setLang] = useState(S.settings.locale === 'en' ? 'en' : 'de');
  const area = useRef(null);
  const edit = (p) => set({ ...def, ...p });
  const q = def.question;
  const editQuestion = (p) => edit({ question: { ...q, ...p } });
  const problem = automationProblem(def, refs);
  const hits = useMemo(
    () => (problem || onlyApiKnows ? null : matching(S, def)),
    [problem, JSON.stringify(def), S.docs]
  );
  const list = subjects(refs);
  /** Removing something that already has content asks first. */
  const drop = (what, empty, run) =>
    empty
      ? run()
      : A.ask(
          `${what} löschen?`,
          'Der Entwurf ändert sich sofort. Die laufende Automation bleibt, bis Sie ihn übernehmen.',
          run
        );

  const event = (e, i) => {
    const change = (p) => edit({ events: patchAt(def.events, i, p) });
    return html`<${Fragment} key=${i}>${i ? html`<div class="or">oder</div>` : null}<div class="bl"><${Select} aria-label="Ereignis" value=${e.id} set=${(id) => change({ id, role: null, days: null })} options=${events} />
      ${
        e.id === 'near'
          ? html`<${Select}
                aria-label="Welches Datum"
                value=${e.role}
                placeholder="Datum wählen …"
                set=${(role) => change({ role })}
                options=${ROLES}
              /><${Value}
                key=${JSON.stringify(e.days)}
                type="number"
                value=${e.days}
                def=${def}
                label="Tage vorher"
                set=${(days) => change({ days })}
              /><span class="unit">Tage vorher</span>`
          : null
      }
      ${
        isAutomationExtensionId(e.id)
          ? html`<${Value}
                key=${JSON.stringify(e.days)}
                type="number"
                value=${e.days}
                def=${def}
                label="Tage danach"
                set=${(days) => change({ days })}
              /><span class="unit">Tage danach</span>`
          : null
      }
      ${def.events.length > 1 ? html`<${IconBtn} n="trash-2" label="Ereignis löschen" onClick=${() => drop('Ereignis', false, () => edit({ events: without(def.events, i) }))} />` : null}</div></${Fragment}>`;
  };
  const condition = (c, i) => {
    const type = automationSubjectType(c.subject, refs);
    const change = (p) => edit({ conditions: patchAt(def.conditions, i, p) });
    const operators = AUTOMATION_OPERATORS_BY_TYPE[type] ?? [];
    return html`<${Fragment} key=${i}>${i ? html`<div class="or">${def.mode === 'any' ? 'oder' : 'und'}</div>` : null}<div class="bl"><${Select} aria-label="Bedingung: Was" value=${type ? c.subject : ''} placeholder="Was prüfen? …" set=${(
      subject
    ) =>
      change({
        subject,
        operator: AUTOMATION_OPERATORS_BY_TYPE[automationSubjectType(subject, refs)]?.[0] ?? 'is',
        value: null,
      })} options=${grouped(list)} />
      ${
        type
          ? html`<${Select}
              aria-label="Bedingung: Vergleich"
              value=${c.operator}
              set=${(operator) => change({ operator, ...(automationOperatorNeedsValue(operator) ? {} : { value: null }) })}
              options=${operators.map((op) => [op, operatorName(type, op)])}
            />`
          : null
      }
      ${type && automationOperatorNeedsValue(c.operator) ? html`<${Value} key=${c.subject + JSON.stringify(c.value)} type=${valueTypeOf(type)} value=${c.value} def=${def} label="Bedingung: Wert" set=${(value) => change({ value })} />` : null}
      <${IconBtn} n="trash-2" label="Bedingung löschen" onClick=${() => drop('Bedingung', !c.subject, () => edit({ conditions: without(def.conditions, i) }))} /></div></${Fragment}>`;
  };
  const insert = (name) => {
    const el = area.current;
    const text = q.text[lang];
    const from = el?.selectionStart ?? text.length;
    editQuestion({
      text: {
        ...q.text,
        [lang]: `${text.slice(0, from)}{${name}}${text.slice(el?.selectionEnd ?? from)}`,
      },
    });
    setTimeout(() => {
      el?.focus();
      el?.setSelectionRange(from + name.length + 2, from + name.length + 2);
    }, 0);
  };
  const addParameter = () => {
    let n = 1;
    while (def.parameters.some((p) => p.name === 'Parameter ' + n)) n++;
    edit({
      parameters: [
        ...def.parameters,
        { id: uid(), name: 'Parameter ' + n, type: 'text', value: null },
      ],
    });
  };
  const texts = JSON.stringify([
    q?.text,
    def.actions.map((x) => x.order),
    q?.answers.map((x) => x.order),
  ]);
  const usedIn = (p) =>
    JSON.stringify([def.events, def.conditions, def.actions, q]).includes(`"p:${p.id}"`) ||
    texts.includes(`{${p.name}}`);
  /** A renamed parameter keeps its place in the texts. */
  const renameParameter = (i, name) => {
    const old = def.parameters[i].name;
    const swap = (t) => (old.trim() && t ? t.split(`{${old}}`).join(`{${name}}`) : t);
    const step = (x) => (x.order === undefined ? x : { ...x, order: swap(x.order) });
    edit({
      parameters: patchAt(def.parameters, i, { name }),
      actions: def.actions.map(step),
      question: q && {
        text: { de: swap(q.text.de), en: swap(q.text.en) },
        answers: q.answers.map(step),
      },
    });
  };
  const missingEnglish = q && [q.text, ...q.answers.map((x) => x.label)].some((t) => !t.en.trim());
  const sample = hits?.[0] ?? S.docs.find((d) => isRead(d) && d.schema);
  const say = (t) => (lang === 'en' && t.en.trim() ? t.en : t.de);
  return html`<div class="bl-g"><div class="stack">
    <${Card} icon="play" title="Wenn" text="Was muss passieren?">${def.events.map(event)}
      ${def.events.length < AUTOMATION_LIMITS.events ? html`<${Btn} icon="plus" onClick=${() => edit({ events: [...def.events, { id: events.find(([id]) => !def.events.some((e) => e.id === id))?.[0] ?? 'near', role: null, days: null }] })}>${def.events.length ? 'Oder ein anderes Ereignis' : 'Ereignis'}</${Btn}>` : null}
      <div class="bl-s"><h3>Bedingungen</h3>${
        def.conditions.length > 1
          ? html`<${Seg}
              label="Verknüpfung"
              value=${def.mode}
              set=${(mode) => edit({ mode })}
              items=${[
                ['all', 'Alle (und)'],
                ['any', 'Eine genügt (oder)'],
              ]}
            />`
          : null
      }</div>
      ${def.conditions.length ? def.conditions.map(condition) : html`<p class="soft">Ohne Bedingung gilt die Automation für jedes Dokument.</p>`}
      ${def.conditions.length < AUTOMATION_LIMITS.conditions ? html`<${Btn} icon="plus" onClick=${() => edit({ conditions: [...def.conditions, { subject: '', operator: 'is', value: null }] })}>Bedingung</${Btn}>` : null}</${Card}>

    <${Card} icon="rocket" title="Dann" text="Was erledigt Docuvate ohne Rückfrage?">
      ${def.actions.map((x, i) => html`<div class="bl" key=${i}><${Action} x=${x} def=${def} label=${`Aktion ${i + 1}`} set=${(p) => edit({ actions: patchAt(def.actions, i, p) })} /><${IconBtn} n="trash-2" label="Aktion löschen" onClick=${() => drop('Aktion', isBlank(x.value), () => edit({ actions: without(def.actions, i) }))} /></div>`)}
      ${def.actions.length ? null : html`<p class="soft">Nichts. Die Automation stellt nur eine Frage.</p>`}
      ${def.actions.length < AUTOMATION_LIMITS.actions ? html`<${Btn} icon="plus" onClick=${() => edit({ actions: [...def.actions, { id: 'folder', value: null }] })}>Aktion</${Btn}>` : null}</${Card}>

    <${Card} icon="circle-help" title="Frage" text="Was sollen Sie selbst entscheiden? Die Frage erscheint unter „Aufgaben“.">
      <label class="lab"><${Switch} on=${!!q} label="Eine Frage stellen" set=${(on) =>
        on
          ? edit({
              question: {
                text: { de: '', en: '' },
                answers: [
                  { id: 'none', value: null, field: null, label: { de: 'Ja', en: 'Yes' } },
                  { id: 'none', value: null, field: null, label: { de: 'Nein', en: 'No' } },
                ],
              },
            })
          : drop('Frage', !q.text.de && !q.text.en, () =>
              edit({ question: null })
            )} />Eine Frage stellen</label>
      ${
        q
          ? html`<${Fragment}><div class="bl-s"><h3>Text</h3><${Seg} label="Sprache der Texte" value=${lang} set=${setLang} items=${LANGUAGES} /></div>
        <textarea ref=${area} rows="2" maxLength=${AUTOMATION_LIMITS.textMax} aria-label=${`Frage (${lang === 'de' ? 'Deutsch' : 'English'})`} placeholder=${lang === 'de' ? 'z. B. „{Dokument}“ kostet {Betrag}. Ist das in Ordnung?' : 'e.g. “{Dokument}” costs {Betrag}. Is that okay?'} value=${q.text[lang]} onChange=${(e) => editQuestion({ text: { ...q.text, [lang]: e.target.value } })}></textarea>
        <div class="bl-t"><${Menu} label="Platzhalter einfügen" align="left" tcls="btn" width=${240} trigger=${html`<${Fragment}><${Icon} n="plus" />Platzhalter</${Fragment}>`} items=${automationPlaceholders(def, refs).map((n) => ({ t: n, run: () => insert(n) }))} />${missingEnglish ? html`<small class="soft">Englisch fehlt teilweise. Englische Nutzer sehen dann den deutschen Text.</small>` : null}</div>
        <h3>Antworten</h3>${q.answers.map((x, i) => {
          const change = (p) => editQuestion({ answers: patchAt(q.answers, i, p) });
          return html`<div class="bl ans" key=${i}>
            <input
              aria-label=${`Antwort ${i + 1}: Text`}
              maxlength="60"
              placeholder=${lang === 'de' ? 'Text der Antwort' : 'Answer'}
              value=${x.label[lang]}
              onChange=${(e) => change({ label: { ...x.label, [lang]: e.target.value } })}
            /><${Action}
              answer
              x=${x}
              def=${def}
              label=${`Antwort ${i + 1}`}
              set=${change}
            /><${IconBtn}
              n="trash-2"
              label="Antwort löschen"
              onClick=${() => drop('Antwort', !x.label.de && !x.label.en, () => editQuestion({ answers: without(q.answers, i) }))}
            />
          </div>`;
        })}
        ${q.answers.length < AUTOMATION_LIMITS.answers ? html`<${Btn} icon="plus" onClick=${() => editQuestion({ answers: [...q.answers, { id: 'none', value: null, field: null, label: { de: '', en: '' } }] })}>Antwort</${Btn}>` : null}</${Fragment}>`
          : null
      }</${Card}>

    <${Card} icon="sliders-horizontal" title="Parameter" text="Werte, die Sie später ändern können, ohne den Ablauf anzufassen.">
      ${def.parameters.map((p, i) => {
        const used = usedIn(p);
        return html`<div class="bl" key=${p.id}>
          <input
            aria-label=${`Parameter ${i + 1}: Name`}
            maxlength="40"
            placeholder="Name"
            value=${p.name}
            onChange=${(e) => renameParameter(i, e.target.value.replace(/[{}]/g, ''))}
          /><${Select}
            aria-label=${`Parameter ${i + 1}: Art`}
            value=${p.type}
            disabled=${used}
            title=${used ? 'Wird schon benutzt' : undefined}
            set=${(type) => edit({ parameters: patchAt(def.parameters, i, { type, value: null }) })}
            options=${Object.entries(VALUE_TYPES)}
          /><${Value}
            key=${p.type + JSON.stringify(p.value)}
            type=${p.type}
            value=${p.value}
            label=${`Parameter ${i + 1}: Wert`}
            set=${(value) => edit({ parameters: patchAt(def.parameters, i, { value }) })}
          /><${IconBtn}
            n="trash-2"
            label="Parameter löschen"
            disabled=${used}
            title=${used ? 'Wird noch benutzt' : 'Parameter löschen'}
            onClick=${() => drop('Parameter', isBlank(p.value), () => edit({ parameters: without(def.parameters, i) }))}
          />
        </div>`;
      })}
      ${def.parameters.length ? null : html`<p class="soft">Noch keine. Beispiel: eine Betragsgrenze oder ein Zielordner.</p>`}
      ${def.parameters.length < AUTOMATION_LIMITS.parameters ? html`<${Btn} icon="plus" onClick=${addParameter}>Parameter</${Btn}>` : null}</${Card}></div>

    <aside class="stack bl-p" aria-label="Vorschau"><section class="box"><h2>Probelauf</h2>${
      hits
        ? html`<p class="soft">
              ${hits.length ? `Trifft jetzt auf ${plural(hits.length, 'Dokument', 'Dokumente')} zu. Es wird nichts verändert.` : 'Trifft im Moment auf kein Dokument zu.'}
            </p>
            ${hits.slice(0, 6).map(
              (d) =>
                html`<a key=${d.id} class="due" href=${BASE + 'doc/' + d.id}
                  ><${Icon} n="file-text" /><span
                    ><b>${d.title}</b><small>${schemaOf(S, d)?.name ?? 'Ohne Schema'}</small></span
                  ></a
                >`
            )}${hits.length > 6 ? html`<p class="soft">und ${hits.length - 6} weitere</p>` : null}`
        : html`<p class="soft">
            ${onlyApiKnows && !problem ? 'Welche Dokumente es trifft, entscheidet sich an dem Tag selbst.' : 'Sobald der Ablauf vollständig ist, sehen Sie hier, welche Dokumente er trifft.'}
          </p>`
    }</section>
      ${
        q
          ? html`<section class="box">
              <h2>So sehen Sie die Frage</h2>
              <p class="ask-t">
                ${(sample ? fillAutomationText(say(q.text), def, factsOf(S, sample), refs) : say(q.text)) || '…'}
              </p>
              <div class="btns col">
                ${q.answers.map((x, i) => html`<span key=${i} class=${'btn' + (i ? '' : ' primary')}>${say(x.label) || '…'}</span>`)}
              </div>
            </section>`
          : null
      }</aside></div>`;
}
