import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [originalPath, inputsPath, roundsArg = '5'] = process.argv.slice(2);
if (!originalPath || !inputsPath) {
  process.stderr.write('usage: node compare.mjs <bundled-original.mjs> <inputs.jsonl> [rounds]\n');
  process.exit(1);
}

const original = await import(pathToFileURL(originalPath).href);
const rust = createRequire(import.meta.url)('./index.cjs');
const inputs = readFileSync(inputsPath, 'utf8')
  .split('\n')
  .filter(Boolean)
  .map(line => JSON.parse(line).args[0]);

let mismatches = 0;
for (const input of inputs) {
  const expected = JSON.stringify(original.rankDetectiveMoves(input));
  const actual = JSON.stringify(rust.rankDetectiveMoves(input));
  if (expected !== actual && mismatches++ < 3) {
    process.stdout.write(`MISMATCH\n  input    ${JSON.stringify(input)}\n  original ${expected}\n  rust     ${actual}\n`);
  }
}
process.stdout.write(`${inputs.length - mismatches}/${inputs.length} inputs match\n`);

function time(fn) {
  const rounds = Number(roundsArg);
  for (const input of inputs) fn(input);
  const started = process.hrtime.bigint();
  for (let round = 0; round < rounds; round++) for (const input of inputs) fn(input);
  return Number(process.hrtime.bigint() - started) / 1000 / (rounds * inputs.length);
}

const originalMicros = time(original.rankDetectiveMoves);
const rustMicros = time(rust.rankDetectiveMoves);
process.stdout.write(
  `original ${originalMicros.toFixed(1)} µs/call, rust ${rustMicros.toFixed(1)} µs/call (bridge included), ` +
    `${(originalMicros / rustMicros).toFixed(1)}x\n`
);
process.exit(mismatches === 0 ? 0 : 1);
