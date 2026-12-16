// Per-check tally over run records: how often each check passed, with the checks that pass by
// default marked, and whether any unflagged check can support a cut.
//
//   node tally.mjs <request.json> <runs.jsonl>...
/* global process, console */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkTally, formatTally, supportsCut } from './decide.mjs';

const args = process.argv.slice(2);
if (args.length < 2) {
  console.error('usage: node tally.mjs <request.json> <runs.jsonl>...');
  process.exit(2);
}
const [requestsFile, ...runFiles] = args;
const spec = JSON.parse(readFileSync(resolve(requestsFile), 'utf8'));
const records = runFiles.flatMap(file =>
  readFileSync(resolve(file), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line)),
);
for (const request of spec.requests) {
  const arms = [...new Set(records.filter(r => r.request === request.id).map(r => r.arm))];
  for (const arm of arms) {
    const tally = checkTally(
      records.filter(r => r.arm === arm),
      request.id,
      request.checks,
    );
    console.log(`${request.id} [${arm}]`);
    console.log(formatTally(tally));
    console.log(`supports a cut: ${supportsCut(tally) ? 'yes' : 'no'}`);
  }
}
