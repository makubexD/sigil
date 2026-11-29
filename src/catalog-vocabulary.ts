/**
 * One vocabulary for languages and stacks (docs/decisions/family-skeleton-standard-2026-10.md):
 * each `language.yaml` names its artifact-name `prefix` and its `stack`, and every stack is
 * declared once in `catalog/standard.yaml`. `catalog-layout` reports these problems; consumer
 * commands never read them.
 *
 * @module
 */
import type { Artifact, LanguageMetadata } from './types';
import type { CatalogStandard } from './catalog-standard';
import { STANDARD_FILE } from './catalog-standard';
import { SHARED_NAMESPACE } from './catalog-layout';

const STACK_FILE_ID_RE = /^stack-(.+)\.md$/;

/**
 * A frontmatter list as strings. `sync` runs before `validate`, so a single string where a list
 * belongs is read as a one-item list, and anything else as none, instead of crashing the check.
 */
function stringList(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

/**
 * A shared rule extended by two rules of one language is prepended to both, so that language loads
 * it twice (the clean-code baseline came through both `*-conventions` and `*-code-quality`).
 */
export function doubleExtendsProblems(artifacts: readonly Artifact[]): string[] {
  const extenders = new Map<string, string[]>();
  for (const artifact of artifacts) {
    const language = artifact.id.split('/')[0] ?? '';
    if (artifact.kind !== 'rule' || language === SHARED_NAMESPACE) continue;
    for (const base of stringList(artifact.frontmatter.extends)) {
      const key = `${language}\u0000${base}`;
      extenders.set(key, [...(extenders.get(key) ?? []), artifact.id]);
    }
  }
  return [...extenders.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([key, ids]) => {
      const [language, base] = key.split('\u0000');
      return `${base} is extended by ${ids.sort().join(' and ')}, so ${language} loads it twice; keep one`;
    });
}

/** Problems with the languages themselves: a missing prefix or stack, an unknown stack, a shared prefix. */
export function languageProblems(
  languages: ReadonlyMap<string, LanguageMetadata>,
  standard: CatalogStandard,
): string[] {
  const stacks = new Set(standard.stacks.map(s => s.id));
  const prefixOwner = new Map<string, string>();
  return [...languages.values()].flatMap(lang => {
    const where = `languages/${lang.id}/language.yaml`;
    const problems: string[] = [];
    if (!lang.prefix) problems.push(`${where} declares no prefix`);
    if (!lang.stack) problems.push(`${where} declares no stack`);
    else if (!stacks.has(lang.stack)) {
      problems.push(`${where}: stack '${lang.stack}' is not declared in ${STANDARD_FILE}`);
    }
    const owner = lang.prefix ? prefixOwner.get(lang.prefix) : undefined;
    if (owner) problems.push(`${where}: prefix '${lang.prefix}' is already ${owner}'s`);
    if (lang.prefix && !owner) prefixOwner.set(lang.prefix, lang.id);
    return problems;
  });
}

/** A language artifact whose name does not start with its language's prefix. */
function prefixProblems(
  artifact: Artifact,
  languages: ReadonlyMap<string, LanguageMetadata>,
): string[] {
  const [namespace = '', name = ''] = artifact.id.split('/');
  const prefix = languages.get(namespace)?.prefix;
  if (!prefix || name.startsWith(`${prefix}-`)) return [];
  return [`name '${name}' does not start with the ${namespace} prefix '${prefix}-'`];
}

/** Stack files (`references/stack-<id>.md`) for a stack the standard does not declare. */
function stackFileProblems(artifact: Artifact, standard: CatalogStandard): string[] {
  const stacks = new Set(standard.stacks.map(s => s.id));
  return (artifact.references ?? []).flatMap(ref => {
    const stack = STACK_FILE_ID_RE.exec(ref.name)?.[1];
    if (!stack || stacks.has(stack)) return [];
    return [`references/${ref.name}: stack '${stack}' is not declared in ${STANDARD_FILE}`];
  });
}

/**
 * A language rule glob that does not start with a double-star segment matches only at the repository
 * root, so a nested project in a monorepo (`apps/web/package.json`) never gets the rule. The
 * double-star form matches the root too.
 */
function globProblems(
  artifact: Artifact,
  languages: ReadonlyMap<string, LanguageMetadata>,
): string[] {
  const namespace = artifact.id.split('/')[0] ?? '';
  if (artifact.kind !== 'rule' || !languages.has(namespace)) return [];
  return stringList(artifact.frontmatter.appliesTo)
    .filter(glob => !glob.startsWith('**/'))
    .map(glob => `appliesTo '${glob}' matches only at the root; start it with **/`);
}

/** Whether `text` has `name` as a whole word, in any case: React is not in "reactive". */
function namesWord(text: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`, 'i').test(text);
}

/** The names a description may use for a language: its id and each part of its display name. */
export function languageNames(lang: LanguageMetadata): string[] {
  return [lang.id, ...lang.displayName.split('/').map(part => part.trim())].filter(Boolean);
}

/**
 * A language artifact whose description never names its language competes with its siblings in
 * a repository that installs two languages (`ts-generate-tests` against `py-generate-tests`): the
 * description is what an AI dispatches on.
 */
function descriptionProblems(
  artifact: Artifact,
  languages: ReadonlyMap<string, LanguageMetadata>,
): string[] {
  const lang = languages.get(artifact.id.split('/')[0] ?? '');
  if (!lang) return [];
  const names = languageNames(lang);
  const description = String(artifact.frontmatter.description ?? '');
  if (names.some(name => namesWord(description, name))) return [];
  return [`description does not name its language (${names.join(', ')})`];
}

/** Words a report template uses as a severity tier; the standard's `severities` picks the allowed ones. */
const TIER_WORDS = new Set([
  'blocker',
  'critical',
  'severe',
  'major',
  'high',
  'moderate',
  'medium',
  'minor',
  'low',
  'nit',
  'trivial',
  'info',
  'informational',
]);
const SUBHEADING_RE = /^#{3,4}[ \t]+(.+?)[ \t]*$/gm;

/**
 * A report tier heading (`#### Major`, `#### Low / Informational`) that is not exactly one declared
 * severity: agents that grade on different scales give a reader two reports that don't compare.
 */
function severityProblems(artifact: Artifact, standard: CatalogStandard): string[] {
  if (standard.severities.length === 0) return [];
  const allowed = new Set(standard.severities);
  return [...artifact.body.matchAll(SUBHEADING_RE)].flatMap(([, text = '']) => {
    const words = text.split('/').map(word => word.trim());
    const isTier = words.every(word => allowed.has(word) || TIER_WORDS.has(word.toLowerCase()));
    if (!isTier || (words.length === 1 && allowed.has(text))) return [];
    const scale = standard.severities.join(', ');
    return [`heading '${text}' is not one severity of ${STANDARD_FILE} (${scale})`];
  });
}

/** What every finding line of a graded report template ends with. */
export const FINDING_RULE_FIELD = 'rule: `<rule>`';

/** The paragraph that tells a reviewer how to fill the field; every graded report carries it word for word. */
export const FINDING_RULE_TEXT =
  "End every finding with `rule:` and the name of the installed rule it breaks, as the rule's file is " +
  'named without its extension. Write `rule: none` when no installed rule covers the finding. Name one ' +
  'rule per finding, and only a rule you have read.';

/** The shallowest heading a report tier uses (`### High`, `#### High`). */
const TIER_DEPTH = 3;
/** How much of an offending finding line a message quotes. */
const QUOTED_CHARS = 40;
const HEADING_RE = /^(#{1,6})[ \t]+(.+?)[ \t]*$/;

/** The finding lines a report template shows under its severity headings; `graded` says it has such headings. */
function templateFindings(body: string, severities: ReadonlySet<string>) {
  const findings: string[] = [];
  let graded = false;
  let inTier = false;
  for (const line of body.split(/\r?\n/)) {
    const heading = HEADING_RE.exec(line);
    if (heading) {
      inTier = heading[1]!.length >= TIER_DEPTH && severities.has(heading[2]!);
      graded ||= inTier;
    } else if (line.startsWith('```')) inTier = false;
    // A placeholder (`...`, `- …`) stands for "same as above"; a line with a slot or a path is a finding.
    else if (inTier && /^- .*[<`]/.test(line)) findings.push(line);
  }
  return { graded, findings };
}

/**
 * An agent's graded report whose findings don't end with the rule field, or that doesn't explain
 * it: a tool can count which rule reviewers cite only when every reviewer writes it the same way.
 */
function findingRuleProblems(artifact: Artifact, standard: CatalogStandard): string[] {
  if (artifact.kind !== 'agent') return [];
  const { graded, findings } = templateFindings(artifact.body, new Set(standard.severities));
  if (!graded) return [];
  const problems = findings
    .filter(line => !line.endsWith(FINDING_RULE_FIELD))
    .map(
      line => `finding '${line.slice(0, QUOTED_CHARS)}…' does not end with ${FINDING_RULE_FIELD}`,
    );
  if (findings.length === 0)
    problems.push('report template shows no finding line under a severity');
  if (!artifact.body.replace(/\s+/g, ' ').includes(FINDING_RULE_TEXT)) {
    problems.push(`report does not explain the rule field; add: ${FINDING_RULE_TEXT}`);
  }
  return problems;
}

/** An artifact's name off its language's prefix, root-only rule globs, undeclared stacks, tiers. */
export function vocabularyProblems(
  artifact: Artifact,
  languages: ReadonlyMap<string, LanguageMetadata>,
  standard: CatalogStandard,
): string[] {
  return [
    ...prefixProblems(artifact, languages),
    ...descriptionProblems(artifact, languages),
    ...globProblems(artifact, languages),
    ...stackFileProblems(artifact, standard),
    ...severityProblems(artifact, standard),
    ...findingRuleProblems(artifact, standard),
  ];
}
