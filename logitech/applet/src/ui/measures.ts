import { SEGMENTED_WINDOW, SPACE, TOOLBAR_HEIGHT, TYPE } from '@dashios/ui';

/** Dashi draws a popover's frame itself, this far round it. */
export const FRAME = SPACE.button;

const WINDOW_HEIGHT = 600;
export const WINDOW = {
  width: 960,
  height: WINDOW_HEIGHT,
  /** Under the chrome row: what a page fills before it scrolls. */
  body: WINDOW_HEIGHT - TOOLBAR_HEIGHT,
  tab: 108,
  side: 120,
} as const;

export const PAGE = { inset: SPACE.page, gap: SPACE.page } as const;

export const CARD = { inset: SPACE.sheet, top: 18, edge: 1, gap: SPACE.button } as const;

/** What a card holds when two share the window's width. */
export const HALF = (WINDOW.width - 2 * PAGE.inset - PAGE.gap) / 2 - 2 * (CARD.inset + CARD.edge);

export const ACTIONS = { width: 304, inset: SPACE.inset, words: SPACE.m } as const;

/** The mouse from above, and the labels at its sides; every place on it is in these pixels. */
export const PICTURE = {
  width: 566,
  height: 420,
  label: { width: 150, height: 52 },
  dot: 12,
  ring: 2,
} as const;

/** Figures larger than Dashi's own 28: the one number a card is about. */
const figure = (size: number): { size: number; line: number } => ({ size, line: size });
export const FIGURES = {
  speed: figure(64),
  battery: figure(52),
  computer: figure(34),
} as const;

export const PRESET = { height: 80, gap: SPACE.gap } as const;
export const COMPUTER = { height: 92, number: 26 } as const;
export const SETTING_ROW = { height: 44, fact: 30 } as const;
export const BATTERY_MARK = { width: 24, height: 12 } as const;
export const EMPTY = { width: 76, height: 92, badge: 32, words: 380 } as const;

const POPOVER_HEADER = 30;
const POPOVER_ROW = 40;
const POPOVER_SPEED = 52;
export const POPOVER = {
  width: 300 - 2 * FRAME,
  height: POPOVER_HEADER + POPOVER_SPEED + 2 * POPOVER_ROW + 3 * SPACE.m,
  header: POPOVER_HEADER,
  row: POPOVER_ROW,
  speed: POPOVER_SPEED,
  segment: 58,
  glyph: 16,
} as const;

/** Equal segments that fill `room`. */
export const segmentWidth = (room: number, count: number): number =>
  Math.floor((room - (count + 1) * SEGMENTED_WINDOW.inset) / count);

export const TITLE = TYPE.field;
