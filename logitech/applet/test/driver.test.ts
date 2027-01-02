import { expect, test } from 'bun:test';
import { MICE } from '@dashios/sdk/mice';
import { type BusctlResult, busError, firstValue } from '../src/bus.ts';
import { Driver, settingsArgs } from '../src/driver.ts';
import { MX_MASTER_3S } from './fake.ts';

function driverOver(answer: Partial<BusctlResult>) {
  const calls: (readonly string[])[] = [];
  const driver = new Driver(async (bus, call) => {
    calls.push([bus, ...call]);
    return { code: 0, stdout: '', stderr: '', ...answer };
  });
  return { driver, calls };
}

const said = (value: unknown): string =>
  JSON.stringify({ type: 's', data: [JSON.stringify(value)] });
const mouse = said(MX_MASTER_3S);

test('settings go as a{sv}, each value with its type', () => {
  expect(settingsArgs({ dpi: 1600, freeSpin: false, thumbWheel: 'volume' })).toEqual([
    '3',
    ...['dpi', 'u', '1600'],
    ...['freeSpin', 'b', 'false'],
    ...['thumbWheel', 's', 'volume'],
  ]);
  expect(settingsArgs({})).toEqual(['0']);
});

test('each call goes to dashi-logitech on the system bus', async () => {
  const { driver, calls } = driverOver({ stdout: mouse });
  const { id } = MX_MASTER_3S;
  await driver.set(id, { dpi: 400 });
  await driver.setButton(id, 'c3', 'launcher');
  await driver.switchHost(id, 2);
  const to = ['system', MICE.destination, MICE.path, MICE.interface];
  expect(calls).toEqual([
    [...to, 'Set', 'sa{sv}', id, '1', 'dpi', 'u', '400'],
    [...to, 'SetButton', 'sss', id, 'c3', 'launcher'],
    [...to, 'SwitchHost', 'su', id, '2'],
  ]);
});

test('an answer that isn’t a mouse is refused, never shown', async () => {
  for (const stdout of ['', 'nonsense', '{"type":"s","data":[]}', said({ id: 4 })]) {
    const { driver } = driverOver({ stdout });
    expect(driver.list()).rejects.toMatchObject({ refusal: 'refused' });
    expect(driver.set('x', { dpi: 400 })).rejects.toMatchObject({ refusal: 'refused' });
  }
});

test('the bus’s own words tell a missing driver from one that may not be reached', async () => {
  const refusals = {
    'Call failed: The name dev.dashi.Mice1 was not provided by any .service files': 'missing',
    'Call failed: Unit dashi-logitech.service not found. ServiceUnknown': 'missing',
    'Failed to connect to bus: No such file or directory': 'missing',
    'Call failed: org.freedesktop.DBus.Error.AccessDenied': 'denied',
    'Call failed: Access denied': 'denied',
    'Call failed: no mouse 046d:b034': 'refused',
  } as const;
  for (const [stderr, refusal] of Object.entries(refusals)) {
    expect(driverOver({ code: 1, stderr }).driver.list()).rejects.toMatchObject({ refusal });
  }
  expect(busError('Call failed: no mouse x\n').message).toBe('no mouse x');
  expect(firstValue('{"type":"s","data":["a"]}')).toBe('a');
});
