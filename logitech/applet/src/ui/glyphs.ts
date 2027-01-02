/** Dashi tints a glyph whole, so what it is drawn in doesn't show. */
const svg = (box: string, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const MOUSE = svg(
  '16 16',
  '<rect x="3.5" y="1.5" width="9" height="13" rx="4.5" stroke-width="1.4"/><path d="M8 4.5V7" stroke-width="1.6"/>',
);

export const EMPTY_MOUSE = svg(
  '76 92',
  '<path d="M38 4c20 0 30 15 30 42S58 88 38 88 8 73 8 46 18 4 38 4Z" stroke-width="2"/><path d="M38 20v16" stroke-width="6"/>',
);

export const ALERT = svg('32 32', '<path d="M16 9v8M16 22.4v.2" stroke-width="3.4"/>');

/** A battery, `share` of it full. */
export function battery(share: number): string {
  const width = 14.4 * Math.min(Math.max(share, 0), 1);
  const charge = `<rect x="2.6" y="2.6" width="${width.toFixed(1)}" height="6.8" rx="1.5" fill="currentColor" stroke="none"/>`;
  return svg(
    '24 12',
    `<rect x=".7" y=".7" width="19.6" height="10.6" rx="3" stroke-width="1.4"/>${charge}<path d="M22 4v4" stroke-width="2"/>`,
  );
}

const picture = (body: string): string =>
  svg('566 420', `<g transform="translate(44 8) scale(.92 .88)">${body}</g>`);

const BODY =
  'M218 50C236 36 316 34 338 54C362 78 374 150 378 222C382 304 372 382 330 414C300 436 246 436 222 414C206 398 194 376 176 354C152 326 138 292 145 262C152 236 184 228 192 202C200 170 198 82 218 50Z';
const THUMB_REST =
  'M192 202C184 228 152 236 145 262C138 292 152 326 176 354C196 336 210 300 210 262C210 238 203 218 192 202Z';
const SEAMS = 'M197 198C236 216 330 216 376 204M277 40V74M277 192V211';
const PARTS = [
  '<rect x="263" y="74" width="28" height="74" rx="14"/>',
  '<rect x="265" y="162" width="24" height="24" rx="8"/>',
  '<rect x="196" y="98" width="15" height="50" rx="7.5"/>',
  '<rect x="194" y="156" width="13" height="25" rx="5"/>',
  '<rect x="187" y="186" width="13" height="25" rx="5" transform="rotate(14 193 198)"/>',
  '<rect x="160" y="262" width="24" height="46" rx="12" transform="rotate(-6 172 285)"/>',
].join('');
const RIDGES =
  'M269 90h16M269 98h16M269 106h16M269 114h16M269 122h16M269 130h16M200 108h7M200 115h7M200 122h7M200 129h7M200 136h7';

/** The mouse in three layers, each tinted its own colour: its shell, the holes its parts sit in, its lines. */
export const SHELL = picture(
  `<g fill="currentColor" stroke="none"><path d="${BODY}" fill-opacity=".1"/><path d="${THUMB_REST}" fill-opacity=".06"/></g>`,
);
export const HOLES = picture(`<g fill="currentColor" stroke="none">${PARTS}</g>`);
export const LINES = picture(
  `<g stroke-opacity=".4" stroke-width="1.3"><path d="${BODY}"/><path d="${THUMB_REST}"/><path d="${SEAMS}"/>${PARTS}</g><path d="${RIDGES}" stroke-opacity=".6" stroke-width="1.5"/>`,
);

/** The lines from the labels to what they name. */
export const leaders = (paths: readonly string[]): string =>
  svg('566 420', `<path d="${paths.join('')}" stroke-opacity=".45" stroke-width="1.2"/>`);
