// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useLocale } from '../context/LocaleContext';
import type { DocFigureKind } from '../content/docs-extended/types';

/* Diagrams for the docs, drawn as SVG so they follow the light and dark theme (colours from CSS). */

type Box = {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub?: string;
  accent?: boolean;
  store?: boolean;
};

function Node({ x, y, w, h, title, sub, accent, store }: Box) {
  return (
    <g className={`df-node${accent ? ' df-accent' : ''}${store ? ' df-store' : ''}`}>
      <rect x={x} y={y} width={w} height={h} rx={store ? 14 : 9} />
      <text
        x={x + w / 2}
        y={sub ? y + h / 2 - 5 : y + h / 2 + 5}
        textAnchor="middle"
        className="df-title"
      >
        {title}
      </text>
      {sub ? (
        <text x={x + w / 2} y={y + h / 2 + 13} textAnchor="middle" className="df-sub">
          {sub}
        </text>
      ) : null}
    </g>
  );
}

function Arrow({ d, label, lx, ly }: { d: string; label?: string; lx?: number; ly?: number }) {
  return (
    <g className="df-edge">
      <path d={d} markerEnd="url(#df-arrow)" />
      {label ? (
        <text x={lx} y={ly} className="df-edge-label">
          {label}
        </text>
      ) : null}
    </g>
  );
}

function Defs() {
  return (
    <defs>
      <marker
        id="df-arrow"
        viewBox="0 0 10 10"
        refX="9"
        refY="5"
        markerWidth="7"
        markerHeight="7"
        orient="auto-start-reverse"
      >
        <path d="M0 0 L10 5 L0 10 z" className="df-arrowhead" />
      </marker>
    </defs>
  );
}

const T = {
  de: {
    web: ['Web-App', 'Browser'],
    scanner: ['Scanner', 'SFTP'],
    sources: ['Postfächer, Speicher', 'Gmail, Outlook, IMAP, S3'],
    assistants: ['KI-Assistenten', 'MCP, REST, SDKs'],
    gateway: ['SFTP-Gateway', 'Go'],
    api: ['API', 'NestJS · Anmeldung · Mandanten · Konnektoren · Outbox'],
    pg: ['PostgreSQL', 'Daten, Vektoren, RLS'],
    s3: ['S3-Speicher', 'Originale'],
    valkey: ['Valkey', 'Warteschlange'],
    worker: ['Worker', 'Python · CPU'],
    pull: 'Abruf',
    extract: 'HTTP /extract',
    p: [
      ['Eingang', 'Upload, Mail, Scanner'],
      ['OCR und Drehung', 'Wörter mit Position'],
      ['Layout-Baum', 'Seite, Spalte, Block'],
      ['Abschnitte, Tabellen', 'LUNA · TACO'],
      ['Einbettung', 'e5-small, int8, CPU'],
      ['Labels, Duplikate', 'NEST, kalibriert'],
      ['Felder mit Beleg', 'Schema, Region'],
      ['Prüfung', 'unsichere Werte'],
    ],
    l: [
      ['Original', 'bleibt unverändert'],
      ['Beobachtungen', 'automatisch erkannt'],
      ['Korrekturen', 'manuell, gehen vor'],
      ['Bestätigt', 'geprüfte Werte'],
      ['Revision', 'veröffentlicht, fest'],
    ],
    rerun: 'Erneute Erkennung ersetzt nur Beobachtungen',
    publish: 'Nur veröffentlichte Revisionen gehen an Anwendungen und Exporte',
  },
  en: {
    web: ['Web app', 'browser'],
    scanner: ['Scanner', 'SFTP'],
    sources: ['Mailboxes, storage', 'Gmail, Outlook, IMAP, S3'],
    assistants: ['AI assistants', 'MCP, REST, SDKs'],
    gateway: ['SFTP gateway', 'Go'],
    api: ['API', 'NestJS · sign-in · tenants · connectors · outbox'],
    pg: ['PostgreSQL', 'data, vectors, RLS'],
    s3: ['S3 storage', 'originals'],
    valkey: ['Valkey', 'queue'],
    worker: ['Worker', 'Python · CPU'],
    pull: 'fetch',
    extract: 'HTTP /extract',
    p: [
      ['Intake', 'upload, mail, scanner'],
      ['OCR and rotation', 'words with position'],
      ['Layout tree', 'page, column, block'],
      ['Sections, tables', 'LUNA · TACO'],
      ['Embedding', 'e5-small, int8, CPU'],
      ['Labels, duplicates', 'NEST, calibrated'],
      ['Fields with evidence', 'schema, region'],
      ['Review', 'uncertain values'],
    ],
    l: [
      ['Original', 'never changed'],
      ['Observations', 'recognized automatically'],
      ['Corrections', 'manual, they win'],
      ['Confirmed', 'reviewed values'],
      ['Revision', 'published, immutable'],
    ],
    rerun: 'Re-recognition only replaces observations',
    publish: 'Only published revisions reach applications and exports',
  },
};

function SystemFigure({ t }: { t: (typeof T)['de'] }) {
  const cols = [20, 210, 400, 590];
  const w = 150;
  const cx = (i: number) => cols[i]! + w / 2;
  const top: [string, string][] = [
    t.web as [string, string],
    t.scanner as [string, string],
    t.sources as [string, string],
    t.assistants as [string, string],
  ];
  const bottom: [string, string][] = [
    t.pg as [string, string],
    t.s3 as [string, string],
    t.valkey as [string, string],
    t.worker as [string, string],
  ];
  return (
    <svg viewBox="0 0 760 380" role="img" className="df-svg">
      <Defs />
      {top.map(([a, b], i) => (
        <Node key={a} x={cols[i]!} y={14} w={w} h={54} title={a} sub={b} />
      ))}
      <Node x={cols[1]!} y={100} w={w} h={46} title={t.gateway[0]!} sub={t.gateway[1]} />
      <Node x={20} y={182} w={720} h={62} title={t.api[0]!} sub={t.api[1]} accent />
      {bottom.map(([a, b], i) => (
        <Node key={a} x={cols[i]!} y={304} w={w} h={58} title={a} sub={b} store={i < 3} />
      ))}
      <Arrow d={`M${cx(0)} 68 V180`} />
      <Arrow d={`M${cx(1)} 68 V98`} />
      <Arrow d={`M${cx(1)} 146 V180`} />
      <Arrow d={`M${cx(2)} 68 V180`} label={t.pull} lx={cx(2) + 8} ly={130} />
      <Arrow d={`M${cx(3)} 68 V180`} />
      {[0, 1, 2].map((i) => (
        <Arrow key={i} d={`M${cx(i)} 244 V302`} />
      ))}
      <Arrow d={`M${cx(3)} 244 V302`} />
      <text x={cx(3) - 8} y={278} textAnchor="end" className="df-edge-label">
        {t.extract}
      </text>
    </svg>
  );
}

function PipelineFigure({ t }: { t: (typeof T)['de'] }) {
  const xs = [14, 202, 390, 578];
  const w = 168;
  return (
    <svg viewBox="0 0 760 270" role="img" className="df-svg">
      <Defs />
      {t.p.slice(0, 4).map(([a, b], i) => (
        <Node key={a} x={xs[i]!} y={14} w={w} h={58} title={a!} sub={b} accent={i === 0} />
      ))}
      {t.p.slice(4).map(([a, b], i) => (
        <Node key={a} x={xs[i]!} y={186} w={w} h={58} title={a!} sub={b} accent={i === 3} />
      ))}
      {[0, 1, 2].map((i) => (
        <Arrow key={`a${i}`} d={`M${xs[i]! + w} 43 H${xs[i + 1]! - 2}`} />
      ))}
      {[0, 1, 2].map((i) => (
        <Arrow key={`b${i}`} d={`M${xs[i]! + w} 215 H${xs[i + 1]! - 2}`} />
      ))}
      <Arrow d={`M${xs[3]! + w / 2} 72 V112 H${xs[0]! + w / 2} V184`} />
    </svg>
  );
}

function LayersFigure({ t }: { t: (typeof T)['de'] }) {
  const w = 132;
  const gap = 17;
  const x = (i: number) => 14 + i * (w + gap);
  return (
    <svg viewBox="0 0 760 186" role="img" className="df-svg">
      <Defs />
      <g className="df-bracket">
        <path d={`M${x(0) + 10} 38 V28 H${x(1) + w - 10} V38`} />
        <text x={(x(0) + x(1) + w) / 2} y={18} textAnchor="middle" className="df-edge-label">
          {t.rerun}
        </text>
      </g>
      {t.l.map(([a, b], i) => (
        <Node
          key={a}
          x={x(i)}
          y={34}
          w={w}
          h={64}
          title={a!}
          sub={b}
          accent={i === 2 || i === 4}
          store={i === 4}
        />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <Arrow key={i} d={`M${x(i) + w} 80 H${x(i + 1) - 2}`} />
      ))}
      <Arrow d={`M${x(4) + w / 2} 112 V152`} />
      <text x={x(4) + w} y={174} textAnchor="end" className="df-edge-label">
        {t.publish}
      </text>
    </svg>
  );
}

export function DocsFigure({ kind, caption }: { kind: DocFigureKind; caption: string }) {
  const { locale } = useLocale();
  const t = T[locale === 'en' ? 'en' : 'de'];
  return (
    <figure className="docs-figure">
      <div className="docs-figure-canvas">
        {kind === 'system' ? (
          <SystemFigure t={t} />
        ) : kind === 'pipeline' ? (
          <PipelineFigure t={t} />
        ) : (
          <LayersFigure t={t} />
        )}
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
