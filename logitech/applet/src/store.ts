import { isMouseAction, type MiceStatus, type Mouse } from '@dashios/sdk/mice';
import { BusError } from './bus.ts';
import { type Change, changed } from './change.ts';
import type { Driver } from './driver.ts';
import type { MouseState, Problem } from './types.ts';

/** Often while a window or the popover shows the mouse; seldom otherwise, for its battery. */
export const POLL_MS = { watched: 2000, idle: 60_000 } as const;

export type Every = (run: () => void, ms: number) => () => void;

const every: Every = (run, ms) => {
  const timer = setInterval(run, ms);
  return () => clearInterval(timer);
};

function problemOf({ driver }: MiceStatus, mouse: Mouse | null): Problem | null {
  if (driver === 'other') return 'other-app';
  if (driver === 'none') return 'not-ready';
  if (!mouse) return 'no-mouse';
  return mouse.online ? null : 'away';
}

const failureWords = (error: unknown): string =>
  `The mouse didn’t take that. ${error instanceof Error ? error.message : String(error)}`;

/** The one place the menu bar item, the popover, the window and the battery notice read. */
export class MouseStore {
  private state: MouseState = { mouse: null, problem: null, failure: null };
  private readonly listeners = new Set<() => void>();
  private watchers = 0;
  private stopPolling: (() => void) | null = null;
  private changes: Promise<unknown> = Promise.resolve();
  private unsent = 0;
  /** Counts changes as they are asked and as they end: a `List` from before either is out of date. */
  private epoch = 0;

  constructor(
    private readonly driver: Pick<Driver, 'list' | 'set' | 'setButton' | 'switchHost'>,
    private readonly poll: Every = every,
  ) {}

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): MouseState => this.state;

  start(): () => void {
    this.repoll();
    return () => {
      this.stopPolling?.();
      this.stopPolling = null;
    };
  }

  /** While something shows the mouse, until the function it returns is called. */
  watch(): () => void {
    this.watchers++;
    this.repoll();
    return () => {
      this.watchers--;
      this.repoll();
    };
  }

  async read(): Promise<void> {
    const { epoch } = this;
    const next = await this.driver.list().then(
      (status): Partial<MouseState> => {
        const mouse = status.mice.find(({ online }) => online) ?? status.mice[0] ?? null;
        return { mouse, problem: problemOf(status, mouse) };
      },
      (error: unknown): Partial<MouseState> => {
        const isDenied = error instanceof BusError && error.refusal === 'denied';
        return { mouse: null, problem: isDenied ? 'not-allowed' : 'no-driver' };
      },
    );
    if (epoch === this.epoch && this.unsent === 0) this.put(next);
  }

  /** Shows `change` at once, then sends it after any before it; false when it didn't go through. */
  change(change: Change): Promise<boolean> {
    return this.send(
      (mouse) => changed(mouse, change),
      async ({ id }) => {
        const { settings = {}, buttons = {} } = change;
        let answer: Mouse | null = null;
        if (Object.keys(settings).length > 0) answer = await this.driver.set(id, settings);
        for (const [control, action] of Object.entries(buttons)) {
          if (isMouseAction(action)) answer = await this.driver.setButton(id, control, action);
        }
        return answer;
      },
    );
  }

  /** The mouse leaves for another computer, and with it, this one. */
  switchHost(host: number): Promise<boolean> {
    return this.send(
      (mouse) => mouse,
      ({ id }) => this.driver.switchHost(id, host),
    );
  }

  dismissFailure = (): void => this.put({ failure: null });

  private send(
    shown: (mouse: Mouse) => Mouse,
    ask: (mouse: Mouse) => Promise<Mouse | null>,
  ): Promise<boolean> {
    const { mouse, problem } = this.state;
    if (!mouse || problem) return Promise.resolve(false);
    this.epoch++;
    this.unsent++;
    this.put({ mouse: shown(mouse), failure: null });
    const sent = this.changes.then(async () => {
      const end = (): void => {
        this.unsent--;
        this.epoch++;
      };
      try {
        const answer = await ask(mouse);
        end();
        if (answer && this.unsent === 0) this.put({ mouse: answer });
        return true;
      } catch (error) {
        end();
        this.put({ failure: failureWords(error) });
        await this.read();
        return false;
      }
    });
    this.changes = sent;
    return sent;
  }

  private repoll(): void {
    this.stopPolling?.();
    const read = (): void => void this.read();
    read();
    this.stopPolling = this.poll(read, this.watchers > 0 ? POLL_MS.watched : POLL_MS.idle);
  }

  private put(next: Partial<MouseState>): void {
    const state = { ...this.state, ...next };
    if (Bun.deepEquals(state, this.state)) return;
    this.state = state;
    for (const listener of [...this.listeners]) listener();
  }
}
