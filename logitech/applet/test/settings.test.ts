import { expect, test } from 'bun:test';
import { changed, resetting } from '../src/change.ts';
import { computersOf } from '../src/computers.ts';
import { DEFAULT_FLICK, dpiRange, flickOf, wheelMode, wheelSettings } from '../src/pointer.ts';
import { MX_MASTER_3S } from './fake.ts';

const WHEEL = { value: 10, min: 0, max: 254, freeSpin: false };

test('the three wheel modes, both ways', () => {
  expect(wheelMode(WHEEL)).toBe('smart');
  expect(wheelMode({ ...WHEEL, value: 0 })).toBe('clicks');
  expect(wheelMode({ ...WHEEL, freeSpin: true })).toBe('free');
  for (const mode of ['clicks', 'smart', 'free'] as const) {
    const { smartShift } = changed(MX_MASTER_3S, { settings: wheelSettings(mode, 20) });
    expect(smartShift && wheelMode(smartShift)).toBe(mode);
  }
});

test('a wheel that always clicks goes back to a light flick, any other to its own', () => {
  expect(flickOf({ ...WHEEL, value: 0 })).toBe(DEFAULT_FLICK);
  expect(flickOf({ ...WHEEL, value: 33 })).toBe(33);
});

test('the speed slider runs over what the mouse offers, a range or a list', () => {
  expect(dpiRange({ value: 1000, min: 200, max: 8000, step: 50 })).toEqual({
    min: 200,
    max: 8000,
    step: 50,
  });
  expect(dpiRange({ value: 800, choices: [800, 400, 3200] })).toMatchObject({
    min: 400,
    max: 3200,
  });
});

test('resetting asks only for what this mouse has, and only the buttons that were changed', () => {
  const mouse = changed(MX_MASTER_3S, {
    settings: { dpi: 2400, thumbWheel: 'volume' },
    buttons: { '53': 'launcher', c3: 'native' },
  });
  expect(resetting(mouse)).toEqual({
    settings: {
      dpi: 1000,
      freeSpin: false,
      smartShift: DEFAULT_FLICK,
      hiResScroll: true,
      invertScroll: false,
      invertThumbWheel: false,
      thumbWheel: 'scroll',
    },
    buttons: { '53': 'native', c3: 'overview' },
  });
  const plain = {
    ...mouse,
    dpi: null,
    smartShift: null,
    hiResScroll: null,
    invertScroll: null,
    invertThumbWheel: null,
    thumbWheel: null,
    buttons: [],
  };
  expect(resetting(plain)).toEqual({ settings: {}, buttons: {} });
});

test('the mouse goes only to a computer that may be paired', () => {
  const hosts = { count: 3, current: 1, paired: [true, true, false] };
  const reachable = (mouse: typeof MX_MASTER_3S): boolean[] =>
    computersOf(mouse).map(({ isReachable }) => isReachable);
  expect(reachable({ ...MX_MASTER_3S, hosts })).toEqual([true, false, false]);
  const paired = [null, true, null];
  expect(reachable({ ...MX_MASTER_3S, hosts: { ...hosts, paired } })).toEqual([true, false, true]);
  expect(computersOf({ ...MX_MASTER_3S, hosts: null })).toEqual([]);
});
