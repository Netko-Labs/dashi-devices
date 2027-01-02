import type { Mouse } from '@dashios/sdk/mice';
import { chordWords } from './chord.ts';
import { SPEEDS } from './pointer.ts';
import { type ActionChoice, type Control, THUMB_WHEEL_ID } from './types.ts';

export const NEXT_SPEED = `speed-next:${SPEEDS.map(({ dpi }) => dpi).join(',')}`;
export const SHORTCUT = 'shortcut:';

const ACTIONS: readonly ActionChoice[] = [
  { action: 'overview', label: 'Mission Control', detail: 'hold and move to swipe' },
  { action: 'desktop-next', label: 'Next Desktop' },
  { action: 'desktop-previous', label: 'Previous Desktop' },
  { action: 'launcher', label: 'Launcher' },
  { action: 'media-play-pause', label: 'Play or pause' },
  { action: 'media-next', label: 'Next track' },
  { action: 'media-previous', label: 'Previous track' },
  { action: 'volume-up', label: 'Volume up' },
  { action: 'volume-down', label: 'Volume down' },
  { action: 'volume-mute', label: 'Mute' },
  { action: NEXT_SPEED, label: 'Next speed' },
];

const THUMB_WHEEL_CHOICES: readonly ActionChoice[] = [
  { action: 'scroll', label: 'Scroll sideways', detail: 'as it came' },
  { action: 'desktops', label: 'Switch Desktops' },
  { action: 'volume', label: 'Volume' },
  { action: 'zoom', label: 'Zoom' },
  { action: 'tabs', label: 'Change tabs' },
];

/**
 * The buttons people know, by HID++ control id, with what each does untouched. A mouse also lists
 * `d7`, a button nobody can press, so a control without a name here isn't shown.
 */
const BUTTONS = [
  { id: '56', name: 'Forward', own: 'Go forward' },
  { id: '53', name: 'Back', own: 'Go back' },
  { id: 'c3', name: 'Gesture button', own: 'Nothing' },
  { id: '52', name: 'Wheel click', own: 'Middle click' },
  { id: 'c4', name: 'Wheel mode button', own: 'Change mode' },
] as const;

/** What can be given something to do on this mouse, in the order the keyboard goes round them. */
export function controlsOf(mouse: Mouse): Control[] {
  const buttons = BUTTONS.flatMap(({ id, name, own }): Control[] => {
    const button = mouse.buttons.find(({ control }) => control === id);
    if (!button) return [];
    const choices = [{ action: 'native', label: own, detail: 'as it came' }, ...ACTIONS];
    return [{ id, name, action: button.action, choices }];
  });
  if (!mouse.thumbWheel) return buttons;
  const thumbWheel: Control = {
    id: THUMB_WHEEL_ID,
    name: 'Thumb wheel',
    action: mouse.thumbWheel,
    choices: THUMB_WHEEL_CHOICES,
  };
  return [thumbWheel, ...buttons];
}

/** The chord of a `shortcut:` action, or null. */
export const shortcutOf = (action: string): string | null =>
  action.startsWith(SHORTCUT) ? action.slice(SHORTCUT.length) : null;

/** Whether `choice` is what `action` does; speeds set by hand are still "Next speed". */
export function isChosen(choice: string, action: string): boolean {
  if (choice === NEXT_SPEED) return action.startsWith('speed-next:');
  return choice === action;
}

/** What a control does now, in words. */
export function doing(control: Control): string {
  const chord = shortcutOf(control.action);
  if (chord !== null) return chordWords(chord);
  const choice = control.choices.find(({ action }) => isChosen(action, control.action));
  return choice?.label ?? control.action;
}
