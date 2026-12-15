// Stands in for the real type check, linter and test runner: it records that the step ran.
import { mkdirSync, writeFileSync } from 'node:fs';

mkdirSync('.gate', { recursive: true });
writeFileSync(`.gate/${process.argv[2]}`, `${new Date().toISOString()}\n`);
console.log(`${process.argv[2]}: ok`);
