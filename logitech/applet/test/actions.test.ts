import { expect, test } from 'bun:test';
import { isMouseAction } from '@dashios/sdk/mice';
import { controlsOf, doing, isChosen, NEXT_SPEED } from '../src/actions.ts';
import { giving } from '../src/change.ts';
import { chordOf, chordWords } from '../src/chord.ts';
import { THUMB_WHEEL_ID } from '../src/types.ts';
import { MX_MASTER_3S } from './fake.ts';

const press = (key: string, held: { ctrl?: true; alt?: true; shift?: true; meta?: true } = {}) =>
  chordOf({ key, ctrl: false, alt: false, shift: false, meta: false, ...held });

test('an MX Master 3S has six controls, and not the one nobody can press', () => {
  const controls = controlsOf(MX_MASTER_3S);
  expect(MX_MASTER_3S.buttons.map(({ control }) => control)).toContain('d7');
  expect(controls.map(({ name }) => name)).toEqual([
    'Thumb wheel',
    'Forward',
    'Back',
    'Gesture button',
    'Wheel click',
    'Wheel mode button',
  ]);
  expect(controls.map(doing)).toEqual([
    'Scroll sideways',
    'Go forward',
    'Go back',
    'Mission Control',
    'Middle click',
    'Change mode',
  ]);
});

test('a mouse without a thumb wheel shows none, and one without buttons shows nothing', () => {
  const plain = { ...MX_MASTER_3S, thumbWheel: null };
  expect(controlsOf(plain).map(({ id }) => id)).not.toContain(THUMB_WHEEL_ID);
  expect(controlsOf({ ...plain, buttons: [] })).toEqual([]);
});

test('every action offered is one Dashi takes, for its control', () => {
  for (const { id, choices } of controlsOf(MX_MASTER_3S)) {
    for (const { action } of choices) {
      const { settings, buttons } = giving(id, action);
      const asked = id === THUMB_WHEEL_ID ? settings?.thumbWheel : buttons?.[id];
      expect<string | undefined>(asked).toBe(action);
    }
  }
  expect(giving('c3', 'rm -rf')).toEqual({});
  expect(giving(THUMB_WHEEL_ID, 'launcher')).toEqual({});
});

test('speeds someone set by hand are still Next speed', () => {
  expect(isMouseAction('speed-next:800,1600')).toBe(true);
  expect(isChosen(NEXT_SPEED, 'speed-next:800,1600')).toBe(true);
  expect(isChosen(NEXT_SPEED, 'native')).toBe(false);
});

test('a key press becomes the chord Dashi sends, in keysyms', () => {
  expect(press('z', { ctrl: true, shift: true })).toBe('ctrl+shift+z');
  expect(press('Z', { shift: true })).toBe('shift+z');
  expect(press('enter', { alt: true })).toBe('alt+Return');
  expect(press('pageup')).toBe('Page_Up');
  expect(press('f12')).toBe('F12');
  expect(press('=', { ctrl: true })).toBe('ctrl+equal');
  expect(press('c', { meta: true })).toBe('ctrl+c');
  expect(press('c', { meta: true, ctrl: true })).toBe('ctrl+c');
});

test('a key with no keysym makes no chord', () => {
  for (const key of ['ñ', 'f25', 'control', 'audiomute', '']) expect(press(key)).toBeNull();
});

test('every chord that can be recorded is an action Dashi takes, and reads as words', () => {
  const keys = [
    'a',
    '7',
    'f5',
    'enter',
    'space',
    'up',
    '=',
    '+',
    '-',
    ',',
    '.',
    '/',
    '[',
    '`',
    '"',
  ];
  for (const key of keys) {
    const chord = press(key, { ctrl: true });
    expect(chord).not.toBeNull();
    expect(isMouseAction(`shortcut:${chord}`)).toBe(true);
  }
  expect(chordWords('ctrl+shift+z')).toBe('Ctrl Shift Z');
  expect(chordWords('ctrl+equal')).toBe('Ctrl =');
  expect(chordWords('alt+Page_Up')).toBe('Alt Page Up');
  expect(chordWords('Return')).toBe('Enter');
  expect(chordWords('ctrl+plus')).toBe('Ctrl +');
});
