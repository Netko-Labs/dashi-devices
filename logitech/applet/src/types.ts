import type { Mouse, ThumbWheelAction } from '@dashios/sdk/mice';

/** Why there is no mouse to set. */
export type Problem = 'no-driver' | 'not-allowed' | 'not-ready' | 'other-app' | 'no-mouse' | 'away';

export interface MouseState {
  mouse: Mouse | null;
  problem: Problem | null;
  /** The last change that didn't go through, in words. */
  failure: string | null;
}

/** What `Set` takes, by its own keys. */
export interface MouseSettings {
  dpi?: number;
  smartShift?: number;
  freeSpin?: boolean;
  hiResScroll?: boolean;
  invertScroll?: boolean;
  invertThumbWheel?: boolean;
  thumbWheel?: ThumbWheelAction;
}

export type WheelMode = 'clicks' | 'smart' | 'free';

export interface ActionChoice {
  action: string;
  label: string;
  detail?: string;
}

export const THUMB_WHEEL_ID = 'thumb-wheel';

/** Something on the mouse that can be given something to do. */
export interface Control {
  /** Its HID++ control id in hex, or `THUMB_WHEEL_ID`. */
  id: string;
  name: string;
  action: string;
  choices: readonly ActionChoice[];
}
