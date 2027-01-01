import { afterAll } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type NativeEvent, type NativeTransport, render } from '@mirinjs/metal';
import type { ReactElement } from 'react';
import { ChoiceStore } from '../src/choices.ts';
import { MouseStore } from '../src/store.ts';
import { FakeDriver } from './fake.ts';

const folder = mkdtempSync(join(tmpdir(), 'logitech-control-'));
afterAll(() => rmSync(folder, { recursive: true }));

const settle = async (): Promise<void> => {
  for (let turn = 0; turn < 5; turn++) await new Promise((done) => setImmediate(done));
};

interface Shown {
  store: MouseStore;
  choices: ChoiceStore;
}

/** Draws `view` on a stand-in for the Metal host, over a mouse nobody has to hold. */
export async function mount(view: (shown: Shown) => ReactElement, driver = new FakeDriver()) {
  const store = new MouseStore(driver, () => () => {});
  const choices = new ChoiceStore(join(folder, `${crypto.randomUUID()}.json`));
  await store.read();
  const listeners: ((event: NativeEvent) => void)[] = [];
  const transport: NativeTransport = {
    send() {},
    onEvent: (listener) => listeners.push(listener),
    onClose() {},
    simulate() {},
    close() {},
  };
  const root = render(view({ store, choices }), transport);
  await settle();

  const has = (testID: string): boolean => root.nodeId(testID) !== undefined;
  const send = async (testID: string, event: (nodeId: string) => NativeEvent): Promise<void> => {
    const nodeId = root.nodeId(testID);
    if (!nodeId) throw new Error(`nothing here is ${testID}`);
    for (const listener of listeners) listener(event(nodeId));
    await settle();
  };
  return {
    driver,
    store,
    choices,
    has,
    tree: (): string => root.lastTree() ?? '',
    press: (testID: string) => send(testID, (nodeId) => ({ type: 'press', nodeId })),
    key: (testID: string, key: string, held: { ctrl?: true; shift?: true } = {}) =>
      send(testID, (nodeId) => ({
        type: 'keydown',
        nodeId,
        key,
        ...{ ctrl: false, alt: false, shift: false, meta: false, repeat: false },
        ...held,
      })),
  };
}
