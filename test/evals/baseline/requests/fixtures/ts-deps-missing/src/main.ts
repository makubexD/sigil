import { readConfig } from './config.ts';

const { port } = readConfig();
console.log(`listening on ${port}`);
