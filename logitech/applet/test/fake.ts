import type { MiceStatus, Mouse, MouseAction } from '@dashios/sdk/mice';
import { parseMice } from '@dashios/sdk/mice';
import recorded from '../../fixtures/mx-master-3s/list.json' with { type: 'json' };
import { BusError } from '../src/bus.ts';
import { changed } from '../src/change.ts';
import type { MouseSettings } from '../src/types.ts';

const list = parseMice(JSON.stringify(recorded));
const mouse = list?.mice[0];
if (!list || !mouse) throw new Error('the recorded MX Master 3S doesn’t read');

/** What dashi-logitech says of the recorded MX Master 3S. */
export const MX_MASTER_3S: Mouse = mouse;

/** dashi-logitech without a bus: it answers from `mouse`, and keeps what it was asked. */
export class FakeDriver {
  readonly calls: unknown[][] = [];
  driver: MiceStatus['driver'] = 'dashi';
  /** Every call ends in this one; `setRefusal` is for changes alone. */
  refusal: BusError | null = null;
  setRefusal: BusError | null = null;
  /** Answers wait for it: a bus that takes its time. */
  delay: Promise<void> = Promise.resolve();

  constructor(public mouse: Mouse | null = MX_MASTER_3S) {}

  async list(): Promise<MiceStatus> {
    const answer = { driver: this.driver, drivenBy: null, mice: this.mouse ? [this.mouse] : [] };
    await this.delay;
    if (this.refusal) throw this.refusal;
    return answer;
  }

  set(id: string, settings: MouseSettings): Promise<Mouse> {
    return this.change(['set', id, settings], (now) => changed(now, { settings }));
  }

  setButton(id: string, control: string, action: MouseAction): Promise<Mouse> {
    return this.change(['button', id, control, action], (now) =>
      changed(now, { buttons: { [control]: action } }),
    );
  }

  switchHost(id: string, host: number): Promise<Mouse> {
    return this.change(['host', id, host], (now) => now);
  }

  private async change(call: unknown[], next: (now: Mouse) => Mouse): Promise<Mouse> {
    this.calls.push(call);
    await this.delay;
    const refusal = this.refusal ?? this.setRefusal;
    if (refusal) throw refusal;
    if (!this.mouse) throw new BusError('no such mouse', 'refused');
    this.mouse = next(this.mouse);
    return this.mouse;
  }
}
