import type { Mouse } from '@dashios/sdk/mice';
import type { MouseState, Problem } from './types.ts';

export const APP_NAME = 'Logitech Control';

const PROBLEMS: Readonly<Record<Problem, { title: string; message: string }>> = {
  'no-driver': {
    title: 'The mouse driver is missing',
    message:
      'Logitech Control needs it to reach the mouse. It comes in the dashi-logitech package.',
  },
  'not-allowed': {
    title: 'Logitech Control may not reach the mouse',
    message: 'Turn Mouse on for it in Settings › Extensions.',
  },
  'not-ready': {
    title: 'Dashi hasn’t picked up the mouse yet',
    message: 'It does a moment after you log in.',
  },
  'other-app': {
    title: 'OpenLogi is running this mouse',
    message: 'Quit OpenLogi and it’s yours to set here.',
  },
  'no-mouse': {
    title: 'No Logitech mouse here',
    message: 'Plug in its receiver, or connect it over Bluetooth.',
  },
  away: {
    title: 'The mouse is away',
    message: 'It’s asleep or on another computer. Move it, or press the button under it.',
  },
};

export const problemWords = (problem: Problem): { title: string; message: string } =>
  PROBLEMS[problem];

const CONNECTIONS: Readonly<Record<Mouse['connection'], string>> = {
  bolt: 'Logi Bolt receiver',
  unifying: 'Unifying receiver',
  bluetooth: 'Bluetooth',
};

export const connectionWords = (mouse: Mouse): string => CONNECTIONS[mouse.connection];

export const mouseName = (mouse: Mouse | null): string => mouse?.name || 'Logitech mouse';

/** "45%", or nothing when the mouse doesn't say. */
export const batteryWords = (mouse: Mouse | null): string | null =>
  typeof mouse?.battery?.percent === 'number' ? `${mouse.battery.percent}%` : null;

/** The menu bar item's tooltip. */
export function tooltipOf({ mouse, problem }: MouseState): string {
  if (problem) return `${APP_NAME} · ${problemWords(problem).title}`;
  if (!mouse) return APP_NAME;
  return [mouseName(mouse), batteryWords(mouse)].filter(Boolean).join(' · ');
}
