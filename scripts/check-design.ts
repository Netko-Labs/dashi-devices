#!/usr/bin/env bun
/**
 * Dashi's design rules for what an applet draws (dashiOS `docs/conventions.md`, H21): no hex
 * colour, and no literal measure in a style. Colours and sizes come from `@dashios/ui`, or are
 * named in a `measures.ts`.
 */

import { Glob } from 'bun';

const HEX = /["'`(\s:=]#[0-9a-fA-F]{3,8}\b/;
const MEASURE =
  /\b(fontSize|lineHeight|padding\w*|margin\w*|gap|rowGap|columnGap|borderRadius|opacity|fontWeight|shadow)\s*:\s*(-?[1-9][\d.]*|["'][a-z]+["'])/;

const folder = process.argv[2];
if (!folder) throw new Error('check-design: give the folder of sources to read');

const offences: string[] = [];
for await (const path of new Glob(`${folder}/**/*.{ts,tsx}`).scan()) {
  const lines = (await Bun.file(path).text()).split('\n');
  for (const [at, line] of lines.entries()) {
    if (/^\s*(\*|\/\/)/.test(line)) continue;
    if (HEX.test(line)) offences.push(`${path}:${at + 1}: a hex colour`);
    if (MEASURE.test(line)) offences.push(`${path}:${at + 1}: a literal measure`);
  }
}
if (offences.length > 0) {
  console.error(offences.join('\n'));
  process.exit(1);
}
console.log('design: no hex colours, no literal measures');
