import {
  MICE,
  type MiceStatus,
  type Mouse,
  type MouseAction,
  parseMice,
  parseMouse,
} from '@dashios/sdk/mice';
import { type BusctlRunner, BusError, busError, firstValue, runBusctl } from './bus.ts';
import type { MouseSettings } from './types.ts';

const TARGET = [MICE.destination, MICE.path, MICE.interface] as const;

/** The system bus; `DASHI_HARDWARE_BUS=session` reaches a fake mouse on the session's (README). */
const busFlag = (): string =>
  process.env.DASHI_HARDWARE_BUS === 'session' ? '--user' : '--system';

/** `a{sv}` for busctl: the count, then each key, its type and its value. */
export function settingsArgs(settings: MouseSettings): string[] {
  const entries = Object.entries(settings).filter(([, value]) => value !== undefined);
  const variant = (value: unknown): string[] => {
    if (typeof value === 'boolean') return ['b', String(value)];
    return [typeof value === 'number' ? 'u' : 's', String(value)];
  };
  return [String(entries.length), ...entries.flatMap(([key, value]) => [key, ...variant(value)])];
}

/** dashi-logitech, which answers from what it knows and never waits on a mouse. */
export class Driver {
  constructor(private readonly run: BusctlRunner = runBusctl) {}

  private async call(method: string, ...args: string[]): Promise<unknown> {
    const result = await this.run([busFlag(), 'call', ...TARGET, method, ...args]);
    if (result.code !== 0) throw busError(result.stderr);
    return firstValue(result.stdout);
  }

  private async change(method: string, ...args: string[]): Promise<Mouse> {
    const mouse = parseMouse(await this.call(method, ...args));
    if (!mouse) throw new BusError('The mouse driver answered something else.', 'refused');
    return mouse;
  }

  async list(): Promise<MiceStatus> {
    const status = parseMice(await this.call('List'));
    if (!status) throw new BusError('The mouse driver answered something else.', 'refused');
    return status;
  }

  set(id: string, settings: MouseSettings): Promise<Mouse> {
    return this.change('Set', 'sa{sv}', id, ...settingsArgs(settings));
  }

  setButton(id: string, control: string, action: MouseAction): Promise<Mouse> {
    return this.change('SetButton', 'sss', id, control, action);
  }

  switchHost(id: string, host: number): Promise<Mouse> {
    return this.change('SwitchHost', 'su', id, String(host));
  }
}
