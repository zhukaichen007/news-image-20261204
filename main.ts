// News-image entry for 4 December 2026 (Node 22, standard library only).
// The image is the entry.png shipped beside this file; this program copies
// it to the output directory make.fun grades, so both graded runs write
// exactly the same bytes. The copy is deterministic: same input file, same
// output bytes, every run. Run locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Grader safety: the output directory itself is never removed, cleared or
// re-permissioned here. In the grader it is a root-owned mount and this
// program runs as an unprivileged user, so touching the directory itself
// would fail; only the single output file inside it is written.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const source = join(here, 'entry.png');
const target = join(outDir, 'entry.png');

// Create the directory when it is missing; when it already exists this is
// a no-op and changes nothing about it.
mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

// Self-check against the gate's limits (bytes and pixel size), reported on
// stderr so a local run shows a problem before submitting. The gate itself
// decides validity; this only warns.
const bytes = readFileSync(source);
const problems: string[] = [];
if (bytes.length > 1048576) {
  problems.push(`entry.png is ${bytes.length} bytes (max 1048576)`);
}
const dims = pngSize(bytes);
if (dims === null) {
  problems.push('entry.png is not a PNG whose size can be read');
} else if (dims.width > 1024 || dims.height > 1024) {
  problems.push(`entry.png is ${dims.width}x${dims.height} pixels (max 1024x1024)`);
}
for (const p of problems) console.error(`main.ts: ${p}`);

// Width and height from a PNG's IHDR chunk, or null when not a PNG.
function pngSize(b: Uint8Array): { width: number; height: number } | null {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 24 || !sig.every((v, i) => b[i] === v)) return null;
  if (String.fromCharCode(...b.subarray(12, 16)) !== 'IHDR') return null;
  const u32 = (at: number): number =>
    ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
  return { width: u32(16), height: u32(20) };
}
