import type { Mouse } from '@dashios/sdk/mice';
import type { MouseSettings, WheelMode } from './types.ts';

export const SPEEDS = [
  { label: 'Precise', dpi: 400 },
  { label: 'Everyday', dpi: 1000 },
  { label: 'Fast', dpi: 2400 },
] as const;

const DPI_STEP = 50;

/** The speeds a mouse offers, as a slider runs over them; it takes the nearest one it has. */
export function dpiRange(dpi: NonNullable<Mouse['dpi']>): {
  min: number;
  max: number;
  step: number;
} {
  if ('min' in dpi) return { min: dpi.min, max: dpi.max, step: Math.max(dpi.step, 1) };
  return { min: Math.min(...dpi.choices), max: Math.max(...dpi.choices), step: DPI_STEP };
}

export const dpiWords = (dpi: number): string => dpi.toLocaleString('en-US');

export const WHEEL_MODES: readonly { mode: WheelMode; label: string; hint: string }[] = [
  { mode: 'clicks', label: 'Clicks', hint: 'Always clicks, a line at a time.' },
  { mode: 'smart', label: 'Smart', hint: 'Clicks, and spins freely when you flick it.' },
  { mode: 'free', label: 'Free', hint: 'Always spins freely.' },
];

export const DEFAULT_FLICK = 10;
/** The service takes up to 254 quarter turns a second; past 50 no hand lets the wheel go. */
export const FLICK_RANGE = { min: 1, max: 50, step: 1 } as const;

type SmartShift = NonNullable<Mouse['smartShift']>;

export function wheelMode({ value, freeSpin }: SmartShift): WheelMode {
  if (freeSpin) return 'free';
  return value === 0 ? 'clicks' : 'smart';
}

/** How hard a flick lets go; a wheel that always clicks remembers none. */
export const flickOf = ({ value }: SmartShift): number => value || DEFAULT_FLICK;

export function wheelSettings(mode: WheelMode, flick: number): MouseSettings {
  if (mode === 'free') return { freeSpin: true };
  return { freeSpin: false, smartShift: mode === 'clicks' ? 0 : flick };
}

export function flickWords(flick: number): string {
  if (flick < 12) return 'A light flick';
  return flick < 30 ? 'A firm flick' : 'A hard flick';
}
