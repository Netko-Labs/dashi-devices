import { expect, test } from 'bun:test';
import { NEXT_SPEED } from '../src/actions.ts';
import { BusError } from '../src/bus.ts';
import { MousePopover } from '../src/ui/popover.tsx';
import { ControlWindow, type TabId } from '../src/ui/window.tsx';
import { FakeDriver, MX_MASTER_3S } from './fake.ts';
import { mount } from './mount.tsx';

const { id } = MX_MASTER_3S;
const hosts = { count: 3, current: 0, paired: [true, true, false] };

const windowAt = (start: TabId, driver?: FakeDriver) =>
  mount(
    ({ store, choices }) => <ControlWindow store={store} choices={choices} start={start} />,
    driver,
  );

test('Buttons: pick a control on the mouse, then what it does', async () => {
  const { press, tree, driver } = await windowAt('buttons');
  expect(tree()).toContain('When you press it');
  await press(`action:${NEXT_SPEED}`);
  await press('control:53');
  await press('action:launcher');
  expect(driver.calls).toEqual([
    ['button', id, 'c3', NEXT_SPEED],
    ['button', id, '53', 'launcher'],
  ]);
});

test('Buttons: the thumb wheel has its own list, and no keyboard shortcut', async () => {
  const { press, tree, has, driver } = await windowAt('buttons');
  await press('control:thumb-wheel');
  expect(tree()).toContain('When you roll it');
  expect(has('action:shortcut')).toBe(false);
  expect(has('action:launcher')).toBe(false);
  await press('action:zoom');
  expect(driver.calls).toEqual([['set', id, { thumbWheel: 'zoom' }]]);
});

test('Buttons: a shortcut is recorded from the keys pressed', async () => {
  const { press, key, tree, has, driver } = await windowAt('buttons');
  await press('action:shortcut');
  await key('shortcut-recorder', 'audiomute');
  expect(tree()).toContain('Not that key. Try another');
  await key('shortcut-recorder', 'z', { ctrl: true, shift: true });
  expect(driver.calls).toEqual([['button', id, 'c3', 'shortcut:ctrl+shift+z']]);
  expect(has('shortcut-recorder')).toBe(false);
  expect(tree()).toContain('Ctrl Shift Z');
});

test('Buttons: Esc, or another control, stops the recording', async () => {
  const { press, key, has, driver } = await windowAt('buttons');
  await press('action:shortcut');
  await key('shortcut-recorder', 'escape');
  expect(has('shortcut-recorder')).toBe(false);
  await press('action:shortcut');
  await press('control:56');
  expect(has('shortcut-recorder')).toBe(false);
  expect(driver.calls).toEqual([]);
});

test('Pointer: the speeds, the wheel and the scrolling', async () => {
  const { press, tree, driver } = await windowAt('pointer');
  await press('speed:2400');
  expect(tree()).toContain('2,400');
  await press('wheel-mode:clicks');
  expect(tree()).toContain('Always clicks, a line at a time.');
  await press('wheel-mode:free');
  await press('toggle:invertScroll');
  expect(driver.calls.map(([, , settings]) => settings)).toEqual([
    { dpi: 2400 },
    { freeSpin: false, smartShift: 0 },
    { freeSpin: true },
    { invertScroll: true },
  ]);
});

test('Pointer and Device show only what the mouse has', async () => {
  const plain = { ...MX_MASTER_3S, dpi: null, smartShift: null, invertThumbWheel: null };
  const pointer = await windowAt('pointer', new FakeDriver(plain));
  expect(pointer.has('speed')).toBe(false);
  expect(pointer.has('wheel')).toBe(false);
  expect(pointer.has('toggle:invertThumbWheel')).toBe(false);
  expect(pointer.has('toggle:invertScroll')).toBe(true);
  const device = await windowAt('device', new FakeDriver({ ...plain, hosts: null, battery: null }));
  expect(device.has('computers')).toBe(false);
  expect(device.has('battery')).toBe(false);
  expect(device.has('this-mouse')).toBe(true);
});

test('Device: the mouse goes only to a paired computer', async () => {
  const { press, has, driver } = await windowAt(
    'device',
    new FakeDriver({ ...MX_MASTER_3S, hosts }),
  );
  expect([0, 1, 2].map((host) => has(`switch:${host}`))).toEqual([false, true, false]);
  await press('switch:1');
  expect(driver.calls).toEqual([['host', id, 1]]);
});

test('Device: Reset puts the mouse and the notice back', async () => {
  const { press, choices, driver } = await windowAt('device');
  await press('low-battery');
  expect(choices.getSnapshot()).toEqual({ isLowBatteryTold: false });
  await driver.setButton(id, '53', 'launcher');
  await press('reset');
  expect(choices.getSnapshot()).toEqual({ isLowBatteryTold: true });
  expect(driver.calls.at(-1)?.[0]).toBe('set');
});

test('a change that didn’t go through is said in the window, until closed', async () => {
  const { press, has, driver, tree } = await windowAt('pointer');
  driver.setRefusal = new BusError('no mouse there', 'refused');
  await press('speed:400');
  expect(tree()).toContain('The mouse didn’t take that. no mouse there');
  await press('failure:close');
  expect(has('failure')).toBe(false);
});

test('with no mouse to set, the window says why, and looks again when asked', async () => {
  const driver = new FakeDriver();
  driver.driver = 'other';
  const { press, has, tree } = await windowAt('buttons', driver);
  expect(tree()).toContain('OpenLogi is running this mouse');
  expect(has('tabs')).toBe(false);
  driver.driver = 'dashi';
  await press('check-again');
  expect(has('tab:buttons')).toBe(true);
});

test('the popover: speed, wheel, computer, and a way to the window', async () => {
  let opened = 0;
  const { press, tree, driver } = await mount(
    ({ store }) => <MousePopover store={store} onOpen={() => opened++} />,
    new FakeDriver({ ...MX_MASTER_3S, hosts }),
  );
  expect(tree()).toContain('MX Master 3S');
  await press('speed:400');
  await press('wheel-mode:free');
  await press('computer:2');
  await press('computer:1');
  await press('open-window');
  expect(driver.calls).toEqual([
    ['set', id, { dpi: 400 }],
    ['set', id, { freeSpin: true }],
    ['host', id, 1],
  ]);
  expect(opened).toBe(1);
});

test('the popover with no mouse says why, and offers nothing to set', async () => {
  const { tree, has } = await mount(
    ({ store }) => <MousePopover store={store} onOpen={() => {}} />,
    new FakeDriver(null),
  );
  expect(tree()).toContain('No Logitech mouse here');
  for (const testID of ['presets', 'wheel-mode', 'computers']) expect(has(testID)).toBe(false);
});
