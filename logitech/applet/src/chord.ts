import type { KeyDownInfo } from '@mirinjs/metal';

/** Metal's key names to the X11 keysyms a chord is written with; letters and digits are the same in both. */
const KEYSYMS: Readonly<Record<string, string>> = {
  enter: 'Return',
  tab: 'Tab',
  space: 'space',
  ' ': 'space',
  backspace: 'BackSpace',
  delete: 'Delete',
  insert: 'Insert',
  escape: 'Escape',
  home: 'Home',
  end: 'End',
  pageup: 'Page_Up',
  pagedown: 'Page_Down',
  left: 'Left',
  right: 'Right',
  up: 'Up',
  down: 'Down',
  '=': 'equal',
  '+': 'plus',
  '-': 'minus',
  _: 'underscore',
  ',': 'comma',
  '<': 'less',
  '.': 'period',
  '>': 'greater',
  '/': 'slash',
  '?': 'question',
  '\\': 'backslash',
  '|': 'bar',
  ';': 'semicolon',
  ':': 'colon',
  "'": 'apostrophe',
  '"': 'quotedbl',
  '[': 'bracketleft',
  '{': 'braceleft',
  ']': 'bracketright',
  '}': 'braceright',
  '`': 'grave',
  '~': 'asciitilde',
};

const WORDS: Readonly<Record<string, string>> = {
  ctrl: 'Ctrl',
  alt: 'Alt',
  shift: 'Shift',
  space: 'Space',
  Page_Up: 'Page Up',
  Page_Down: 'Page Down',
  Return: 'Enter',
  BackSpace: 'Backspace',
};

function keysymOf(key: string): string | null {
  const named = KEYSYMS[key];
  if (named) return named;
  if (/^f([1-9]|1\d|2[0-4])$/.test(key)) return key.toUpperCase();
  return /^[a-z0-9]$/i.test(key) ? key.toLowerCase() : null;
}

/**
 * The chord a key press makes (`ctrl+shift+z`), or null for a key that can't be sent. ❖ counts as
 * Ctrl: that is what Dashi turns it into for the apps a mouse's shortcut goes to.
 */
export function chordOf({
  key,
  ctrl,
  alt,
  shift,
  meta,
}: Pick<KeyDownInfo, 'key' | 'ctrl' | 'alt' | 'shift' | 'meta'>): string | null {
  const keysym = keysymOf(key);
  if (!keysym) return null;
  const held = [ctrl || meta ? 'ctrl' : '', alt ? 'alt' : '', shift ? 'shift' : ''];
  return [...held.filter(Boolean), keysym].join('+');
}

/** "Ctrl Shift Z". */
export function chordWords(chord: string): string {
  const typed = Object.entries(KEYSYMS);
  return chord
    .split('+')
    .map((part) => {
      const sign = typed.find(([key, keysym]) => keysym === part && /^[^a-z ]$/.test(key))?.[0];
      return WORDS[part] ?? sign ?? (part.length === 1 ? part.toUpperCase() : part);
    })
    .join(' ');
}
