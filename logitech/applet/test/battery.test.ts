import { afterAll, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ChoiceStore } from '../src/choices.ts';
import { notifyWith, watchBattery } from '../src/low-battery.ts';
import type { MouseState } from '../src/types.ts';
import { tooltipOf } from '../src/words.ts';
import { MX_MASTER_3S } from './fake.ts';

const folder = mkdtempSync(join(tmpdir(), 'logitech-control-'));
afterAll(() => rmSync(folder, { recursive: true }));

function watched(isLowBatteryTold = true) {
  const choices = { isLowBatteryTold };
  const notices: string[] = [];
  let state: MouseState = { mouse: null, problem: null, failure: null };
  let look = (): void => {};
  watchBattery(
    {
      getSnapshot: () => state,
      subscribe: (listener) => {
        look = listener;
        return () => {};
      },
    },
    { getSnapshot: () => choices },
    async (title) => void notices.push(title),
  );
  const at = (percent: number | null, charging = false): void => {
    state = { ...state, mouse: { ...MX_MASTER_3S, battery: { percent, charging } } };
    look();
  };
  return { at, notices, choices };
}

test('a low battery is told once, until it has been charged', () => {
  const { at, notices } = watched();
  for (const percent of [45, 11, 10, 9, 12, 10, 8]) at(percent);
  expect(notices).toEqual(['MX Master 3S is down to 10%']);
  at(8, true);
  expect(notices).toHaveLength(1);
  at(60);
  at(10);
  expect(notices).toHaveLength(2);
});

test('nothing is told when it’s off, or when the mouse doesn’t say', () => {
  const { at, notices, choices } = watched(false);
  at(5);
  at(null);
  expect(notices).toEqual([]);
  choices.isLowBatteryTold = true;
  at(5);
  expect(notices).toEqual(['MX Master 3S is down to 5%']);
});

test('the notice is one call to the session’s notifications', async () => {
  const calls: (readonly string[])[] = [];
  const notify = notifyWith(async (bus, call) => {
    calls.push([bus, ...call]);
    return { code: 0, stdout: '', stderr: '' };
  });
  await notify('Low', 'Charge it soon.');
  const [signature, ...values] = calls[0]?.slice(5) ?? [];
  expect(calls[0]?.[0]).toBe('user');
  expect(signature).toBe('susssasa{sv}i');
  expect(values).toEqual(['Logitech Control', '0', '', 'Low', 'Charge it soon.', '0', '0', '-1']);
});

test('the real busctl reads the notice as a call, its -1 included', async () => {
  const source = join(import.meta.dir, '../src/low-battery.ts');
  const script = `import { notifyWith } from '${source}'; await notifyWith()('Low', 'Charge it.');`;
  // A process of its own with nothing but a dead bus: Bun.spawn ignores changes to process.env, so
  // a notice sent from this one would show on the desktop of whoever runs the tests.
  const child = Bun.spawn([process.execPath, '-e', script], {
    env: { PATH: process.env.PATH, DBUS_SESSION_BUS_ADDRESS: `unix:path=${folder}/no-bus` },
    stderr: 'pipe',
  });
  expect(await new Response(child.stderr).text()).toContain('Failed to connect');
});

test('the choice is kept in a file, and a broken file is a fresh start', () => {
  const path = join(folder, 'deep/choices.json');
  const choices = new ChoiceStore(path);
  expect(choices.getSnapshot()).toEqual({ isLowBatteryTold: true });
  choices.set({ isLowBatteryTold: false });
  expect(new ChoiceStore(path).getSnapshot()).toEqual({ isLowBatteryTold: false });
  choices.reset();
  expect(new ChoiceStore(path).getSnapshot()).toEqual({ isLowBatteryTold: true });
  for (const broken of ['', 'null', '[]', '{"isLowBatteryTold":']) {
    writeFileSync(path, broken);
    expect(new ChoiceStore(path).getSnapshot()).toEqual({ isLowBatteryTold: true });
  }
});

test('the menu bar’s tooltip says the mouse and its battery, or what is in the way', () => {
  const state: MouseState = { mouse: MX_MASTER_3S, problem: null, failure: null };
  const battery = { percent: 45, charging: false };
  expect(tooltipOf({ ...state, mouse: { ...MX_MASTER_3S, battery } })).toBe('MX Master 3S · 45%');
  expect(tooltipOf({ ...state, mouse: { ...MX_MASTER_3S, battery: null } })).toBe('MX Master 3S');
  expect(tooltipOf({ ...state, mouse: null })).toBe('Logitech Control');
  expect(tooltipOf({ ...state, problem: 'away' })).toBe('Logitech Control · The mouse is away');
});
