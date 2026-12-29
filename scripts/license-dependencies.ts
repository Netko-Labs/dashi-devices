#!/usr/bin/env bun
/**
 * Writes the LICENSE.dependencies each driver's package ships: every crate linked into it, with
 * the licence and notices that must travel with the binary. `--check` writes nothing and fails on
 * a stale file. Both fail when a spec's License: tag doesn't cover a crate.
 */

import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DRIVERS, type Driver, ROOT } from './drivers.ts';

const PERMISSIVE = new Set(
  'MIT Apache-2.0 BSD-2-Clause BSD-3-Clause 0BSD ISC Zlib Unicode-3.0 MPL-2.0'.split(' '),
);
const NOTICE_FILE = /^(licen[cs]e|copying|notice|unlicense|copyright)([-._].*)?$/i;
const REGISTRY = join(Bun.env.CARGO_HOME ?? join(homedir(), '.cargo'), 'registry/src');

interface Crate {
  id: string;
  license: string;
}

/** The crates linked in on any platform; this repository's own carry its licence. */
function linked(driver: Driver): Crate[] {
  const tree = Bun.spawnSync(
    // biome-ignore format: one flag and its value to a line reads worse
    ['cargo', 'tree', '--color', 'never', '--locked', '-p', driver.name, '-e', 'normal', '--target', 'all', '--prefix', 'none', '--format', '{p}|{l}'],
    { cwd: ROOT, stderr: 'inherit' },
  );
  if (!tree.success) throw new Error(`cargo tree -p ${driver.name} failed`);
  const lines = new Set(tree.stdout.toString().replaceAll(' (*)', '').trim().split('\n'));
  return [...lines]
    .filter((line) => !line.includes(`(${ROOT}`))
    .map((line) => {
      const [, name, version, license] = /^(\S+) v(\S+).*\|(.*)$/.exec(line) ?? [];
      return { id: `${name}-${version}`, license: license ?? '' };
    })
    .sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** An AND of OR groups, which is how crates write them; anything fancier fails and gets a look. */
export function isCovered(expression: string, tag: Set<string>): boolean {
  return expression
    .replaceAll('/', ' OR ')
    .split(/ AND (?![^(]*\))/)
    .every((group) =>
      group
        .replace(/[()]/g, '')
        .split(' OR ')
        .some((id) => tag.has(id.trim())),
    );
}

async function notices(crate: Crate): Promise<{ name: string; text: string }[]> {
  const dir = readdirSync(REGISTRY)
    .map((index) => join(REGISTRY, index, crate.id))
    .find((path) => readdirSync(join(path, '..')).includes(crate.id));
  if (!dir) throw new Error(`${crate.id} has no sources in ${REGISTRY} (run cargo fetch)`);
  const names = readdirSync(dir).filter((name) => NOTICE_FILE.test(name));
  return Promise.all(
    names.sort().map(async (name) => {
      const text = await Bun.file(join(dir, name)).text();
      return {
        name,
        text: text
          .replace(/\r\n/g, '\n')
          .replace(/[ \t]+$/gm, '')
          .trimEnd(),
      };
    }),
  );
}

async function render(driver: Driver, crates: Crate[]): Promise<string> {
  const texts = new Map<string, { name: string; text: string; ids: string[] }>();
  const bare: string[] = [];
  for (const crate of crates) {
    const files = await notices(crate);
    if (files.length === 0) bare.push(crate.id);
    for (const { name, text } of files) {
      const key = createHash('sha256').update(text).digest('hex');
      const known = texts.get(key);
      if (known) known.ids.push(crate.id);
      else texts.set(key, { name, text, ids: [crate.id] });
    }
  }
  const rule = '='.repeat(78);
  return [
    `# ${driver.name}: the libraries linked or bundled, and their licenses.`,
    '# Written by scripts/license-dependencies.ts from the lockfile; edit nothing here.',
    '',
    ...crates.map(({ id, license }) => `${id}: ${license}`),
    '',
    '# Notices',
    '',
    ...(bare.length > 0
      ? [
          `# These packages carry no license file in their sources; their license is the one named above: ${bare.join(', ')}`,
          '',
        ]
      : []),
    ...[...texts.values()].flatMap(({ name, text, ids }) => [
      rule,
      `${name}: ${ids.join(', ')}`,
      rule,
      '',
      text,
      '',
    ]),
  ].join('\n');
}

if (import.meta.main) {
  const isCheck = process.argv.includes('--check');
  for (const driver of DRIVERS) {
    const crates = linked(driver);
    const tag = new Set(/^License:\s*(.+)$/m.exec(await driver.spec.text())?.[1]?.split(' AND '));
    for (const id of tag) {
      if (!PERMISSIVE.has(id)) throw new Error(`${driver.name}: ${id} is not a permissive licence`);
    }
    for (const { id, license } of crates) {
      if (!isCovered(license, tag)) {
        throw new Error(`${driver.name}: its License: tag doesn't cover ${id} (${license})`);
      }
    }
    const file = Bun.file(
      join(driver.packaging, `usr/share/licenses/${driver.name}/LICENSE.dependencies`),
    );
    const now = await render(driver, crates);
    if (isCheck && (await file.text()) !== now) {
      throw new Error(`${file.name} is stale: run scripts/license-dependencies.ts and commit it`);
    }
    if (!isCheck) await Bun.write(file, now);
    console.log(`${driver.name}: ${crates.length} crates`);
  }
}
