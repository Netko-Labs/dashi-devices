import { expect, test } from 'bun:test';
import { join } from 'node:path';
import { MICE, parseMice } from '@dashios/sdk/mice';

const DRIVER = join(import.meta.dir, '..');
const read = (path: string): Promise<string> => Bun.file(join(DRIVER, path)).text();

test("Dashi's parser keeps every field the driver sends", async () => {
  const list = await read('fixtures/mx-master-3s/list.json');
  const sent: unknown = JSON.parse(list);
  // The parser drops what it doesn't know in silence, so compare the whole reply.
  expect(sent).toHaveProperty('mice.0.id', '046d:b034');
  expect<unknown>(parseMice(list)).toEqual(sent);
});

test('the service answers at the address Dashi calls', async () => {
  const share = 'packaging/usr/share/dbus-1';
  const { destination, path, interface: name } = MICE;
  const unit = await read('packaging/usr/lib/systemd/system/dashi-logitech.service');
  expect(unit).toContain(`\nBusName=${destination}\n`);
  expect(await read(`${share}/system-services/${destination}.service`)).toContain(
    `\nName=${destination}\n`,
  );
  expect(await read(`${share}/system.d/${destination}.conf`)).toContain(`own="${destination}"`);
  const serve = await read('src/serve.rs');
  expect(serve).toContain(`BUS_NAME: &str = "${destination}"`);
  expect(serve).toContain(`OBJECT_PATH: &str = "${path}"`);
  expect(serve).toContain(`#[interface(name = "${name}")]`);
});

test('the service gets the hidraw nodes and no capability', async () => {
  const unit = await read('packaging/usr/lib/systemd/system/dashi-logitech.service');
  const lines = unit.split('\n');
  for (const line of [
    'NoNewPrivileges=yes',
    'ProtectSystem=strict',
    'PrivateNetwork=yes',
    'DevicePolicy=closed',
    'CapabilityBoundingSet=',
  ]) {
    expect(lines).toContain(line);
  }
  expect(lines.filter((line) => line.startsWith('DeviceAllow='))).toEqual([
    'DeviceAllow=char-hidraw rw',
  ]);
  expect(unit).not.toContain('ReadWritePaths=');
});
