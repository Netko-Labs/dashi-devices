import { join, resolve } from 'node:path';
import type { BunFile } from 'bun';

export const ROOT = resolve(import.meta.dir, '..');

export interface Driver {
  name: string;
  packaging: string;
  spec: BunFile;
}

/** Every folder with a `packaging/*.spec`. */
export const DRIVERS: Driver[] = [...new Bun.Glob('*/packaging/*.spec').scanSync(ROOT)]
  .sort()
  .map((spec) => ({
    name: spec.replace(/^.*\/|\.spec$/g, ''),
    packaging: join(ROOT, spec, '..'),
    spec: Bun.file(join(ROOT, spec)),
  }));
