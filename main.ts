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

import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const source = join(here, 'entry.png');
const target = join(outDir, 'entry.png');

// --verify re-checks an already-written output without rewriting it:
// useful for a second look at a graded run's directory. It reads the
// entry.png already in the output directory, validates it the same way,
// and reports path, byte size and sha256.
if (process.argv.includes('--verify')) {
  const existing = readFileSync(target);
  const failures = validateOutput(existing);
  if (failures.length > 0) {
    for (const f of failures) console.error(`main.ts: invalid output: ${f}`);
    process.exit(1);
  }
  console.log(
    `main.ts: verified ${target} (${existing.length} bytes, sha256 ${sha256(existing)})`,
  );
  process.exit(0);
}

// Create the directory when it is missing; when it already exists this is
// a no-op and changes nothing about it.
mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

// Validate the file actually written to the output directory, not just the
// source beside this program: read it back and fail loudly (exit 1) if it
// is not a 1024x1024 PNG within the gate's 1 MiB limit. A bad output must
// never pass silently as a good submission.
const written = readFileSync(target);
const failures = validateOutput(written);
if (failures.length > 0) {
  for (const f of failures) console.error(`main.ts: invalid output: ${f}`);
  process.exit(1);
}
console.log(
  `main.ts: wrote ${target} (${written.length} bytes, sha256 ${sha256(written)})`,
);

// The output checks, shared by the normal run and --verify: PNG magic and
// IHDR, exactly 1024x1024, at most 1 MiB. Returns the list of failures.
function validateOutput(b: Uint8Array): string[] {
  const failures: string[] = [];
  if (b.length > 1048576) {
    failures.push(`entry.png is ${b.length} bytes (max 1048576)`);
  }
  const dims = pngSize(b);
  if (dims === null) {
    failures.push('entry.png is not a PNG whose size can be read');
  } else if (dims.width !== 1024 || dims.height !== 1024) {
    failures.push(`entry.png is ${dims.width}x${dims.height} pixels (must be 1024x1024)`);
  }
  return failures;
}

function sha256(b: Uint8Array): string {
  return createHash('sha256').update(b).digest('hex');
}

// Width and height from a PNG's IHDR chunk, or null when not a PNG.
function pngSize(b: Uint8Array): { width: number; height: number } | null {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 24 || !sig.every((v, i) => b[i] === v)) return null;
  if (String.fromCharCode(...b.subarray(12, 16)) !== 'IHDR') return null;
  const u32 = (at: number): number =>
    ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
  return { width: u32(16), height: u32(20) };
}
