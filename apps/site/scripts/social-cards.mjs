/**
 * The picture shown when a page is shared (WhatsApp, Slack, LinkedIn …), one per page, drawn from
 * the page's own title. Runs inside the prerender step.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import satori from 'satori';
import sharp from 'sharp';

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;
/** WhatsApp drops larger pictures. */
const MAX_BYTES = 300 * 1024;

const siteRoot = join(fileURLToPath(import.meta.url), '..', '..');
const require = createRequire(import.meta.url);
const font = (weight) => ({
  name: 'Inter',
  weight,
  style: 'normal',
  data: readFileSync(require.resolve(`@fontsource/inter/files/inter-latin-${weight}-normal.woff`)),
});
const fonts = [font(500), font(700)];
const dataUri = (type, bytes) => `data:${type};base64,${Buffer.from(bytes).toString('base64')}`;
const mascot = dataUri('image/png', readFileSync(join(siteRoot, 'assets', 'mascot-card.png')));
const mark = dataUri('image/svg+xml', readFileSync(join(siteRoot, 'public', 'favicon.svg')));

const box = (style, ...children) => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children },
});
const image = (src, width, height) => ({ type: 'img', props: { src, width, height } });

function headingSize(text) {
  const longestWord = Math.max(...text.split(/[\s-]+/).map((word) => word.length));
  if (longestWord > 20) return 54;
  if (text.length > 44 || longestWord > 16) return 62;
  return text.length > 24 ? 72 : 84;
}

/** @param {{ eyebrow: string, heading: string, text: string, chips: string[] }} card */
export async function renderSocialCard({ eyebrow, heading, text, chips }) {
  // A heading over two lines leaves room for two rows of chips.
  const shown = chips.slice(0, heading.length > 18 ? 3 : 5);
  const tree = box(
    {
      width: '100%',
      height: '100%',
      boxSizing: 'border-box',
      padding: '56px 48px 56px 72px',
      fontFamily: 'Inter',
      fontWeight: 500,
      color: '#120f09',
      backgroundColor: '#f6f1e9',
      backgroundImage:
        'radial-gradient(circle at 84% 52%, #ffd9a0 0%, #fbc48d 18%, #f8dcc0 42%, #f6f1e9 68%)',
    },
    box(
      { flexDirection: 'column', justifyContent: 'space-between', width: 760 },
      box(
        { alignItems: 'center', fontSize: 38, fontWeight: 700 },
        image(mark, 50, 50),
        box({ marginLeft: 16 }, 'Docuvate')
      ),
      box(
        { flexDirection: 'column' },
        ...(eyebrow
          ? [box({ fontSize: 30, fontWeight: 700, color: '#a83000', marginBottom: 14 }, eyebrow)]
          : []),
        box(
          {
            fontSize: headingSize(heading),
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: '-0.03em',
          },
          heading
        ),
        shown.length > 0
          ? box(
              { flexWrap: 'wrap', marginTop: 28 },
              ...shown.map((chip) =>
                box(
                  {
                    fontSize: 27,
                    padding: '9px 20px',
                    margin: '0 12px 12px 0',
                    borderRadius: 999,
                    backgroundColor: '#ffffff',
                    border: '2px solid #e4d8c8',
                  },
                  chip
                )
              )
            )
          : box(
              {
                fontSize: 31,
                lineHeight: 1.4,
                marginTop: 24,
                color: '#4d463b',
                display: 'block',
                lineClamp: 3,
              },
              text
            )
      ),
      box({ fontSize: 28, color: '#4d463b' }, 'docuvate.de')
    ),
    box({ flexGrow: 1, alignItems: 'center', justifyContent: 'flex-end' }, image(mascot, 299, 360))
  );
  const svg = await satori(tree, { width: CARD_WIDTH, height: CARD_HEIGHT, fonts });
  const jpeg = await sharp(Buffer.from(svg)).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  if (jpeg.length > MAX_BYTES) {
    throw new Error(`Social card "${heading}" has ${jpeg.length} bytes, limit ${MAX_BYTES}`);
  }
  return jpeg;
}
