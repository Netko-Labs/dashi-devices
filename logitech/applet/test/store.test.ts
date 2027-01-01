import { expect, test } from 'bun:test';
import { BusError } from '../src/bus.ts';
import { MouseStore, POLL_MS } from '../src/store.ts';
import { FakeDriver, MX_MASTER_3S } from './fake.ts';

const { id } = MX_MASTER_3S;
const settle = (): Promise<void> => new Promise((done) => setImmediate(done));

async function storeOver(driver = new FakeDriver()) {
  const store = new MouseStore(driver, () => () => {});
  await store.read();
  const dpi = (): number | undefined => store.getSnapshot().mouse?.dpi?.value;
  return { driver, store, dpi };
}

/** A bus that answers only when told to. */
function slowly(driver: FakeDriver): () => void {
  const { promise, resolve } = Promise.withResolvers<void>();
  driver.delay = promise;
  return resolve;
}

test('a change shows at once, and is sent', async () => {
  const { driver, store, dpi } = await storeOver();
  const answer = slowly(driver);
  const sent = store.change({ settings: { dpi: 2400 } });
  expect(dpi()).toBe(2400);
  answer();
  expect(await sent).toBe(true);
  expect(driver.calls).toEqual([['set', id, { dpi: 2400 }]]);
  expect(dpi()).toBe(2400);
});

test('changes go one after the other, settings before buttons', async () => {
  const { driver, store } = await storeOver();
  await Promise.all([
    store.change({ settings: { dpi: 400 }, buttons: { c3: 'launcher', '53': 'volume-up' } }),
    store.change({ settings: { dpi: 2400 } }),
  ]);
  expect(driver.calls.map(([method, , what]) => [method, what])).toEqual([
    ['set', { dpi: 400 }],
    ['button', '53'],
    ['button', 'c3'],
    ['set', { dpi: 2400 }],
  ]);
});

test('a list from before a change never undoes it', async () => {
  const { driver, store, dpi } = await storeOver();
  const answerList = slowly(driver);
  const read = store.read();
  driver.delay = Promise.resolve();
  await store.change({ settings: { dpi: 2400 } });
  answerList();
  await read;
  expect(dpi()).toBe(2400);
});

test('nor does one asked while the change was on its way', async () => {
  const { driver, store, dpi } = await storeOver();
  const answerChange = slowly(driver);
  const sent = store.change({ settings: { dpi: 2400 } });
  await settle();
  const answerList = slowly(driver);
  const read = store.read();
  answerChange();
  await sent;
  answerList();
  await read;
  expect(dpi()).toBe(2400);
});

test('a change the driver refuses goes back, and says why until dismissed', async () => {
  const { driver, store, dpi } = await storeOver();
  const before = dpi();
  driver.setRefusal = new BusError('no mouse there', 'refused');
  expect(await store.change({ settings: { dpi: 2400 } })).toBe(false);
  expect(dpi()).toBe(before);
  expect(store.getSnapshot().failure).toBe('The mouse didn’t take that. no mouse there');
  store.dismissFailure();
  expect(store.getSnapshot().failure).toBeNull();
});

test('a change after a refused one still goes', async () => {
  const { driver, store, dpi } = await storeOver();
  driver.setRefusal = new BusError('busy', 'refused');
  const refused = store.change({ settings: { dpi: 400 } });
  await refused;
  driver.setRefusal = null;
  expect(await store.change({ settings: { dpi: 2400 } })).toBe(true);
  expect(dpi()).toBe(2400);
  expect(store.getSnapshot().failure).toBeNull();
});

test('each thing that can be in the way has its own name', async () => {
  const problemWith = async (set: (driver: FakeDriver) => void) => {
    const driver = new FakeDriver();
    set(driver);
    const { store } = await storeOver(driver);
    expect(await store.change({ settings: { dpi: 400 } })).toBe(
      store.getSnapshot().problem === null,
    );
    return store.getSnapshot().problem;
  };
  const refusing = (refusal: 'missing' | 'denied') => (driver: FakeDriver) => {
    driver.refusal = new BusError('', refusal);
  };
  expect(await problemWith(() => {})).toBeNull();
  expect(await problemWith(refusing('missing'))).toBe('no-driver');
  expect(await problemWith(refusing('denied'))).toBe('not-allowed');
  expect(await problemWith((driver) => (driver.driver = 'other'))).toBe('other-app');
  expect(await problemWith((driver) => (driver.driver = 'none'))).toBe('not-ready');
  expect(await problemWith((driver) => (driver.mouse = null))).toBe('no-mouse');
  const away = { ...MX_MASTER_3S, online: false };
  expect(await problemWith((driver) => (driver.mouse = away))).toBe('away');
});

test('it asks often only while something shows the mouse', async () => {
  const polls: number[] = [];
  let stopped = 0;
  const store = new MouseStore(new FakeDriver(), (_, ms) => {
    polls.push(ms);
    return () => stopped++;
  });
  const stop = store.start();
  const unwatch = [store.watch(), store.watch()];
  for (const end of unwatch) end();
  expect(polls).toEqual([
    POLL_MS.idle,
    POLL_MS.watched,
    POLL_MS.watched,
    POLL_MS.watched,
    POLL_MS.idle,
  ]);
  stop();
  expect(stopped).toBe(polls.length);
  await settle();
});
