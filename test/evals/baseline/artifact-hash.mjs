// A short fingerprint of an installed artifact's files, so a run record can name what was installed.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const sha256 = data => createHash('sha256').update(data).digest('hex');

/**
 * Hash the files listed in <dir>/.sigil/manifest.json, read from disk.
 * The manifest is not hashed itself: its installedAt changes every run.
 */
export function artifactHash(dir) {
  const manifestPath = join(dir, '.sigil', 'manifest.json');
  if (!existsSync(manifestPath)) return null;
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const lines = (manifest.entries ?? [])
    .flatMap(entry => entry.files ?? [])
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    .map(({ path }) => {
      const file = join(dir, path);
      return `${path}:${existsSync(file) ? sha256(readFileSync(file)) : 'missing'}`;
    });
  return sha256(lines.join('\n')).slice(0, 12);
}
