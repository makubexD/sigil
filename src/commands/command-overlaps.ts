/**
 * A skill installed next to a command or skill the project already had for the same job: the same
 * name, or the name without its language prefix (`py-generate-tests` beside
 * `.claude/commands/generate-tests.md`). Two entries then answer one request and nothing says which
 * to use. `sigil add` and `sigil status` print these as notes; nothing is changed.
 *
 * Where to look is data: a target's `legacyCommandDirs`, and the folder each installed skill was
 * written to. Files sigil itself installed never count.
 *
 * @module
 */
import fs from 'fs';
import path from 'path';
import { SHARED_NAMESPACE } from '../catalog-layout';
import type { ManifestEntry } from '../manifest/types';
import type { Target } from '../types';
import { getAllTargets } from '../targets';
import { duplicateLoads } from './status-overlaps';

const SKILL_FILE = 'SKILL.md';
const ADVICE = 'Keep one: with both, nothing says which to use.';

const posixPath = (file: string) => file.split(path.sep).join('/');

/** The names an existing command could have for this skill's job: its own, and that without the language prefix. */
function jobNames(id: string): string[] {
  const [namespace = '', name = ''] = id.split('/');
  const cut = name.indexOf('-');
  return namespace === SHARED_NAMESPACE || cut < 0 ? [name] : [name, name.slice(cut + 1)];
}

/** Project-relative files that would hold a command or skill named like `entry`'s. */
function candidateFiles(entry: ManifestEntry, target: Target | undefined): string[] {
  const skillRoots = entry.files
    .map(file => posixPath(file.path))
    .filter(file => path.posix.basename(file) === SKILL_FILE)
    .map(file => path.posix.dirname(path.posix.dirname(file)));
  return jobNames(entry.id).flatMap(name => [
    ...(target?.legacyCommandDirs ?? []).map(dir => `${dir}/${name}.md`),
    ...skillRoots.map(root => `${root}/${name}/${SKILL_FILE}`),
  ]);
}

/** The files, not sigil's own, that hold a command or skill for `entry`'s job. */
function existingFor(
  projectDir: string,
  entry: ManifestEntry,
  target: Target | undefined,
  owned: ReadonlySet<string>,
): string[] {
  return [...new Set(candidateFiles(entry, target))].filter(
    file => !owned.has(file) && fs.existsSync(path.join(projectDir, file)),
  );
}

/**
 * One note per installed skill that sits beside a command or skill sigil did not install. `ids`
 * limits the notes to those artifacts, so `add` reports only the install it just made.
 */
export function commandOverlaps(
  projectDir: string,
  entries: readonly ManifestEntry[],
  targets: readonly Target[],
  ids?: readonly string[],
): string[] {
  const owned = new Set(entries.flatMap(e => e.files.map(file => posixPath(file.path))));
  const wanted = ids && new Set(ids);
  return entries
    .filter(entry => entry.kind === 'skill' && (!wanted || wanted.has(entry.id)))
    .flatMap(entry => {
      const target = targets.find(t => t.name === entry.target);
      const found = existingFor(projectDir, entry, target, owned);
      if (found.length === 0) return [];
      const files = found.join(', ');
      return [
        `${entry.id} does the same job as ${files}, which this project already had. ${ADVICE}`,
      ];
    });
}

/** Every overlap note `sigil status` prints: artifacts a tool loads twice, then duplicated commands. */
export function statusOverlapNotes(
  projectDir: string,
  entries: readonly ManifestEntry[],
): string[] {
  const targets = getAllTargets();
  return [...duplicateLoads(entries, targets), ...commandOverlaps(projectDir, entries, targets)];
}
