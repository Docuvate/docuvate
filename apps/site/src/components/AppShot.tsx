// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/** A real picture of the app, one per colour scheme. No drawn interface here. */
export function AppShot({
  name,
  height,
  phoneHeight,
  text,
}: {
  name: string;
  /** At a width of 1000. */
  height: number;
  /** At a width of 354; set when there is a picture of the app on a phone, too. */
  phoneHeight?: number;
  text: { caption: string; alt: string };
}) {
  return (
    <figure className="lp-shot">
      {(['light', 'dark'] as const).map((theme) => (
        <picture key={theme} className={`lp-shot-${theme}`}>
          {phoneHeight ? (
            <source
              media="(max-width: 600px)"
              srcSet={`/app/${name}-${theme}-phone.webp`}
              width={354}
              height={phoneHeight}
            />
          ) : null}
          <img
            src={`/app/${name}-${theme}-1000.webp`}
            srcSet={`/app/${name}-${theme}-1000.webp 1000w, /app/${name}-${theme}-2000.webp 2000w`}
            sizes="(max-width: 1000px) 92vw, 1100px"
            width={1000}
            height={height}
            alt={text.alt}
            loading="lazy"
            decoding="async"
          />
        </picture>
      ))}
      <figcaption>{text.caption}</figcaption>
    </figure>
  );
}
