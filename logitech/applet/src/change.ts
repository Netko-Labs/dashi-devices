import {
  isMouseAction,
  type Mouse,
  THUMB_WHEEL_ACTIONS,
  type ThumbWheelAction,
} from '@dashios/sdk/mice';
import { DEFAULT_FLICK, wheelSettings } from './pointer.ts';
import { type MouseSettings, THUMB_WHEEL_ID } from './types.ts';

/** Everything one change asks of the mouse: settings in one call, and a call for each button. */
export interface Change {
  settings?: MouseSettings;
  buttons?: Readonly<Record<string, string>>;
}

/** What giving `control` something to do asks; nothing for an action Dashi doesn't know. */
export function giving(control: string, action: string): Change {
  if (control !== THUMB_WHEEL_ID) {
    return isMouseAction(action) ? { buttons: { [control]: action } } : {};
  }
  const isThumbWheelAction = (name: string): name is ThumbWheelAction =>
    THUMB_WHEEL_ACTIONS.some((each) => each === name);
  return isThumbWheelAction(action) ? { settings: { thumbWheel: action } } : {};
}

const OVERVIEW_BUTTON = 'c3';

/** Back to how Dashi sets a mouse it has just met; only what this one has. */
export function resetting(mouse: Mouse): Change {
  const settings: MouseSettings = {
    ...(mouse.dpi && { dpi: 1000 }),
    ...(mouse.smartShift && wheelSettings('smart', DEFAULT_FLICK)),
    ...(mouse.hiResScroll !== null && { hiResScroll: true }),
    ...(mouse.invertScroll !== null && { invertScroll: false }),
    ...(mouse.invertThumbWheel !== null && { invertThumbWheel: false }),
    ...(mouse.thumbWheel && { thumbWheel: 'scroll' as const }),
  };
  const buttons = Object.fromEntries(
    mouse.buttons
      .map(({ control, action }) => ({
        control,
        action,
        first: control === OVERVIEW_BUTTON ? 'overview' : 'native',
      }))
      .filter(({ action, first }) => action !== first)
      .map(({ control, first }) => [control, first]),
  );
  return { settings, buttons };
}

/** The mouse as it will answer once `change` is done, to show at once. */
export function changed(mouse: Mouse, { settings = {}, buttons = {} }: Change): Mouse {
  const { dpi, smartShift, freeSpin, ...rest } = settings;
  const wheel = mouse.smartShift;
  return {
    ...mouse,
    ...rest,
    dpi: mouse.dpi && { ...mouse.dpi, value: dpi ?? mouse.dpi.value },
    smartShift: wheel && {
      ...wheel,
      value: smartShift ?? wheel.value,
      freeSpin: freeSpin ?? wheel.freeSpin,
    },
    buttons: mouse.buttons.map((button) => ({
      ...button,
      action: buttons[button.control] ?? button.action,
    })),
  };
}
