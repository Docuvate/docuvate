// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ReactNode } from 'react';
import type { PrismContent } from '../content/prism/types';

/** Start and end height of each ray on the right side of the prism. */
const RAYS = [
  [318, 90, 40],
  [337, 131, 113],
  [354, 179, 186],
  [374, 222, 259],
] as const;

export function PrismRays({ text }: { text: PrismContent['rays'] }) {
  return (
    <div className="prism-panel">
      <svg className="prism-rays" viewBox="0 0 640 290" role="img" aria-label={text.label}>
        <path className="prism-ray-glass" d="M262 24 372 262H152Z" />
        <path className="prism-ray-in" d="M12 158H188" />
        <text x="12" y="134">
          {text.document}
        </text>
        {RAYS.map(([x, y, end], i) => (
          <g key={end} data-ray={i + 1}>
            <path d={`M${x} ${y} 480 ${end}`} />
            <text x="498" y={end + 8}>
              {text.views[i]}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function Box(props: {
  at: readonly [x: number, y: number, width: number, height: number];
  title: ReactNode;
  sub?: ReactNode;
  accent?: boolean;
}) {
  const [x, y, width, height] = props.at;
  const middle = x + width / 2;
  return (
    <g className={`df-node${props.accent ? ' df-accent' : ''}`}>
      <rect x={x} y={y} width={width} height={height} rx="8" />
      <text x={middle} y={y + height / 2 + (props.sub ? -3 : 5)} className="df-title">
        {props.title}
      </text>
      {props.sub ? (
        <text x={middle} y={y + height / 2 + 14} className="df-sub">
          {props.sub}
        </text>
      ) : null}
    </g>
  );
}

const low = (letter: string, index: string) => (
  <>
    {letter}
    <tspan dy="3">{index}</tspan>
    <tspan dy="-3">&#8203;</tspan>
  </>
);

export function PrismNetwork({ text }: { text: PrismContent['network'] }) {
  return (
    <div className="prism-panel prism-scroll" tabIndex={0}>
      <svg
        className="df-svg prism-network"
        viewBox="0 0 720 318"
        role="img"
        aria-label={text.label}
      >
        <defs>
          <marker
            id="prism-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0 10 5 0 10z" className="df-arrowhead" />
          </marker>
        </defs>
        {[16, 8, 0].map((d) => (
          <rect
            key={d}
            className="prism-network-place"
            x={12 + d}
            y={36 - d}
            width="488"
            height="184"
            rx="8"
          />
        ))}
        <text x="28" y="60" className="prism-network-note">
          {text.everyPlace}
        </text>
        <Box at={[28, 78, 150, 48]} title={text.features} sub={text.featuresSub} />
        <Box at={[28, 150, 150, 48]} title={text.similar} sub={text.similarSub} accent />
        <Box at={[236, 108, 122, 60]} title={text.units} sub="ReLU" />
        <Box at={[406, 114, 70, 48]} title={low('z', 'i')} />
        <Box at={[236, 254, 122, 48]} title={text.field} sub={text.fieldSub} />
        <Box at={[406, 254, 70, 48]} title={low('z', '∅')} />
        <Box
          at={[560, 164, 148, 68]}
          title="Softmax"
          sub={
            <>
              {low('p', '1')} … {low('p', 'n')} , {low('p', '∅')}
            </>
          }
          accent
        />
        {[
          'M180 102 234 129',
          'M180 174 234 147',
          'M360 138H403',
          'M360 278H403',
          'M502 138 557 178',
          'M478 278 557 218',
        ].map((d) => (
          <path key={d} d={d} className="prism-network-arrow" markerEnd="url(#prism-arrow)" />
        ))}
      </svg>
    </div>
  );
}
