import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

/** What the applet keeps for itself; the mouse's own settings are the driver's to save. */
export interface Choices {
  isLowBatteryTold: boolean;
}

const FIRST: Choices = { isLowBatteryTold: true };

/** In the sandbox, home is the applet's own data folder. */
export const CHOICES_FILE = join(homedir(), '.config/logitech-control/choices.json');

function read(path: string): Choices {
  try {
    const saved: unknown = JSON.parse(readFileSync(path, 'utf8'));
    if (typeof saved !== 'object' || saved === null || !('isLowBatteryTold' in saved)) return FIRST;
    return { isLowBatteryTold: saved.isLowBatteryTold !== false };
  } catch {
    return FIRST;
  }
}

export class ChoiceStore {
  private choices: Choices;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly path: string = CHOICES_FILE) {
    this.choices = read(path);
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): Choices => this.choices;

  set(next: Partial<Choices>): void {
    this.choices = { ...this.choices, ...next };
    mkdirSync(dirname(this.path), { recursive: true });
    writeFileSync(this.path, `${JSON.stringify(this.choices, null, 2)}\n`);
    for (const listener of [...this.listeners]) listener();
  }

  reset(): void {
    this.set(FIRST);
  }
}
