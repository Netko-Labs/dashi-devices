import { afterAll, expect, test } from 'bun:test';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import recorded from '../../fixtures/mx-master-3s/list.json' with { type: 'json' };
import manifest from '../applet.json' with { type: 'json' };

const folder = mkdtempSync(join(tmpdir(), 'logitech-entry-'));
afterAll(() => rmSync(folder, { recursive: true }));

/** A `busctl` that only ever answers `List`, so the test reaches no bus. */
function standInBusctl(): void {
  const answer = JSON.stringify({ type: 's', data: [JSON.stringify(recorded)] });
  writeFileSync(join(folder, 'answer.json'), answer);
  writeFileSync(join(folder, 'busctl'), `#!/bin/sh\nexec cat '${join(folder, 'answer.json')}'\n`);
  chmodSync(join(folder, 'busctl'), 0o755);
}

test('what Dashi starts says hello, shows the mouse in the menu bar, and stops when told', async () => {
  standInBusctl();
  const said: unknown[] = [];
  const shown = Promise.withResolvers<void>();
  let rest = '';
  const shell = Bun.listen({
    unix: join(folder, 'applets.sock'),
    socket: {
      data(socket, chunk) {
        const lines = (rest + chunk.toString()).split('\n');
        rest = lines.pop() ?? '';
        for (const line of lines) {
          said.push(JSON.parse(line));
          if (said.length === 1) {
            socket.write(`${JSON.stringify({ type: 'welcome', protocol: protocolOf(said[0]) })}\n`);
          }
          if (line.includes('MX Master 3S')) shown.resolve();
        }
      },
    },
  });
  const applet = Bun.spawn([process.execPath, 'src/main.tsx'], {
    cwd: join(import.meta.dir, '..'),
    env: {
      PATH: `${folder}:${process.env.PATH}`,
      HOME: folder,
      XDG_RUNTIME_DIR: folder,
      DASHI_APPLETS_SOCKET: join(folder, 'applets.sock'),
    },
    stderr: 'pipe',
  });
  const early = applet.exited.then(async () => {
    throw new Error(`it ended: ${await new Response(applet.stderr).text()}`);
  });
  await Promise.race([shown.promise, early]);
  expect(said[0]).toMatchObject({ type: 'hello', manifest: { id: manifest.id } });
  expect(said.at(-1)).toMatchObject({
    type: 'applet',
    applet: { menu: [{ id: 'open', label: 'Open Logitech Control…' }] },
  });
  early.catch(() => {});
  applet.kill('SIGTERM');
  expect(await applet.exited).toBe(0);
  shell.stop(true);
});

function protocolOf(hello: unknown): number {
  const isHello = typeof hello === 'object' && hello !== null && 'protocol' in hello;
  return isHello && typeof hello.protocol === 'number' ? hello.protocol : 0;
}
