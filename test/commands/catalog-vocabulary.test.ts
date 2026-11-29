/**
 * One vocabulary as data: each language.yaml names its artifact `prefix` and its `stack`, every stack
 * is declared once in catalog/standard.yaml, and `catalog-layout` holds the catalog to it. Families
 * are data too, so `catalog-symmetry` sees one concern under several names as one family.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadCatalog } from '../../dist-cli/load';
import { runConformance } from '../../dist-cli/commands/sync/conformance/detect';
import { declaredFindings } from '../../dist-cli/commands/sync/conformance/rules/catalog-symmetry';
import { loadCatalogStandard, parseCatalogStandard } from '../../dist-cli/catalog-standard';
import { getAllTargets } from '../../dist-cli/targets/index';
import { FINDING_RULE_FIELD, FINDING_RULE_TEXT } from '../../dist-cli/catalog-vocabulary';
import { CATALOG_DIR, loadBundledCatalog } from '../helpers/catalog';
import { withTempDirAsync } from '../helpers/temp-dir';

const STANDARD = 'stacks:\n  - id: dotnet\n    displayName: .NET\n';
const csharpYaml = (extra: string) => `displayName: "C#"\n${extra}globs:\n  - "**/*.cs"\n`;
const rule = (id: string) =>
  `---\nid: ${id}\nkind: rule\ntitle: P\ndescription: A C# probe.\n---\n\n- **P.** x\n`;

/** The catalog-layout findings for a catalog made of `files` (catalog-relative path → content). */
async function layoutFindings(files: Record<string, string>): Promise<string[]> {
  let out: string[] = [];
  await withTempDirAsync(async root => {
    for (const [rel, content] of Object.entries(files)) {
      const file = path.join(root, rel);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
    }
    const catalog = await loadCatalog(root);
    out = runConformance(catalog, getAllTargets(), { ruleId: 'catalog-layout' }).map(f => f.detail);
  });
  return out;
}

describe('catalog vocabulary (catalog-layout)', () => {
  it('should accept a language with a declared prefix and stack', async () => {
    const found = await layoutFindings({
      'standard.yaml': STANDARD,
      'languages/csharp/language.yaml': csharpYaml('prefix: cs\nstack: dotnet\n'),
      'languages/csharp/rules/cs-p.rule.md': rule('csharp/cs-p'),
    });
    assert.deepEqual(found, []);
  });

  it('should flag a language without a prefix, and a stack the standard does not declare', async () => {
    const found = await layoutFindings({
      'standard.yaml': STANDARD,
      'languages/csharp/language.yaml': csharpYaml('stack: java\n'),
    });
    assert.ok(
      found.some(d => /declares no prefix/.test(d)),
      found.join('\n'),
    );
    assert.ok(
      found.some(d => /stack 'java' is not declared/.test(d)),
      found.join('\n'),
    );
  });

  it("should flag a name that doesn't start with its language's prefix", async () => {
    const found = await layoutFindings({
      'standard.yaml': STANDARD,
      'languages/csharp/language.yaml': csharpYaml('prefix: cs\nstack: dotnet\n'),
      'languages/csharp/rules/dotnet-p.rule.md': rule('csharp/dotnet-p'),
    });
    assert.deepEqual(found, ["name 'dotnet-p' does not start with the csharp prefix 'cs-'"]);
  });

  it("should flag a language artifact whose description doesn't name its language", async () => {
    const found = await layoutFindings({
      'standard.yaml': STANDARD,
      'languages/csharp/language.yaml': csharpYaml('prefix: cs\nstack: dotnet\n'),
      'languages/csharp/rules/cs-p.rule.md': rule('csharp/cs-p').replace('A C# probe.', 'A probe.'),
      'languages/csharp/rules/cs-q.rule.md': rule('csharp/cs-q'),
    });
    assert.deepEqual(found, ['description does not name its language (csharp, C#)']);
  });

  it('should flag a language rule glob that matches only at the repository root', async () => {
    const anchored = rule('csharp/cs-p').replace('---\n\n', 'appliesTo:\n  - .gitignore\n---\n\n');
    const found = await layoutFindings({
      'standard.yaml': STANDARD,
      'languages/csharp/language.yaml': csharpYaml('prefix: cs\nstack: dotnet\n'),
      'languages/csharp/rules/cs-p.rule.md': anchored,
    });
    assert.deepEqual(found, ["appliesTo '.gitignore' matches only at the root; start it with **/"]);
  });

  it('should flag a shared rule that two rules of one language extend (it loads twice)', async () => {
    const extending = (id: string) =>
      rule(id).replace('---\n\n', 'extends:\n  - shared/base\n---\n\n');
    const found = await layoutFindings({
      'standard.yaml': STANDARD,
      'languages/csharp/language.yaml': csharpYaml('prefix: cs\nstack: dotnet\n'),
      'shared/rules/base.rule.md': rule('shared/base'),
      'languages/csharp/rules/cs-a.rule.md': extending('csharp/cs-a'),
      'languages/csharp/rules/cs-b.rule.md': extending('csharp/cs-b'),
    });
    assert.deepEqual(found, [
      'shared/base is extended by csharp/cs-a and csharp/cs-b, so csharp loads it twice; keep one',
    ]);
  });

  it('should not crash on a single-string appliesTo or extends (sync runs before validate)', async () => {
    const scalar = rule('csharp/cs-p').replace(
      '---\n\n',
      'appliesTo: .gitignore\nextends: shared/base\n---\n\n',
    );
    const found = await layoutFindings({
      'standard.yaml': STANDARD,
      'languages/csharp/language.yaml': csharpYaml('prefix: cs\nstack: dotnet\n'),
      'languages/csharp/rules/cs-p.rule.md': scalar,
    });
    assert.deepEqual(found, ["appliesTo '.gitignore' matches only at the root; start it with **/"]);
  });

  it('should match a language name as a word, not inside another word', async () => {
    const reactive = rule('react/react-p').replace('A C# probe.', 'Keeps state reactive.');
    const found = await layoutFindings({
      'standard.yaml': 'stacks:\n  - id: node-ts\n    displayName: Node\n',
      'languages/react/language.yaml': 'displayName: "React"\nprefix: react\nstack: node-ts\n',
      'languages/react/rules/react-p.rule.md': reactive,
    });
    assert.deepEqual(found, ['description does not name its language (react, React)']);
  });

  it('should hold report tier headings to the declared severities', async () => {
    const template = (tiers: string[]) =>
      rule('shared/p').replace(
        '- **P.** x',
        `\`\`\`\n${tiers.map(t => `#### ${t}`).join('\n')}\n\`\`\``,
      );
    const scale = `${STANDARD}severities: [Critical, High, Medium, Low]\n`;
    const ok = await layoutFindings({
      'standard.yaml': scale,
      'shared/rules/p.rule.md': template(['Critical', 'High', 'Medium', 'Low', 'Examples']),
    });
    assert.deepEqual(ok, []);
    const found = await layoutFindings({
      'standard.yaml': scale,
      'shared/rules/p.rule.md': template(['Major', 'Low / Informational', 'High / Medium / Low']),
    });
    assert.equal(found.length, 3, found.join('\n'));
    assert.ok(
      found.every(d => /not one severity of standard\.yaml/.test(d)),
      found.join('\n'),
    );
  });

  it('should hold an agent report to the rule field on every finding', async () => {
    const agent = (body: string) =>
      `---\nid: shared/p\nkind: agent\nname: p\ntitle: P\ndescription: A probe.\n---\n\n${body}\n`;
    const report = (finding: string, text: string) =>
      agent(
        `\`\`\`\n#### Critical\n${finding}\n\n#### High\n...\n#### Low\n- …\n\`\`\`\n\n${text}`,
      );
    const scale = `${STANDARD}severities: [Critical, High, Medium, Low]\n`;
    const findings = (body: string) =>
      layoutFindings({ 'standard.yaml': scale, 'shared/agents/p.agent.md': body });
    const wrapped = FINDING_RULE_TEXT.replace('named without', 'named\nwithout');

    assert.deepEqual(
      await findings(report(`- \`<file>\` — <issue>. ${FINDING_RULE_FIELD}`, wrapped)),
      [],
    );
    assert.deepEqual(await findings(agent('## Output\n\n- `<file>` — no tiers, no field.')), []);

    const noField = await findings(report('- `<file>` — <issue>.', wrapped));
    assert.equal(noField.length, 1, noField.join('\n'));
    assert.match(noField[0] ?? '', /does not end with rule: `<rule>`/);

    const noText = await findings(report(`- <issue>. ${FINDING_RULE_FIELD}`, 'Omit empty tiers.'));
    assert.equal(noText.length, 1, noText.join('\n'));
    assert.match(noText[0] ?? '', /does not explain the rule field/);

    const noFinding = await findings(report('...', wrapped));
    assert.deepEqual(noFinding, ['report template shows no finding line under a severity']);
  });

  it('should carry the rule field in every catalog reviewer that grades findings', async () => {
    const catalog = await loadBundledCatalog();
    const graded = catalog.artifacts.filter(
      a => a.kind === 'agent' && /^#### Critical$/m.test(a.body),
    );
    assert.ok(graded.length >= 22, `only ${graded.length} graded reviewers`);
    for (const agent of graded) {
      assert.ok(agent.body.includes(FINDING_RULE_FIELD), agent.id);
    }
  });

  it('should name standard.yaml when its YAML does not parse', () => {
    assert.throws(() => parseCatalogStandard('families: [', 'the-file'), /the-file/);
  });

  it('should reject two families with one id, or a skeleton naming one section twice', () => {
    const fam = (id: string, sections = '') =>
      `  - id: ${id}\n    kind: rule\n    members: [a/b-${id}]\n${sections}`;
    assert.throws(
      () => parseCatalogStandard(`families:\n${fam('x')}${fam('x')}`, 's'),
      /family id 'x'/,
    );
    assert.throws(
      () => parseCatalogStandard(`families:\n${fam('y', '    sections: [A, "1. A"]\n')}`, 's'),
      /section '1. A' twice/,
    );
  });

  it('should leave a catalog without standard.yaml to the older checks', async () => {
    const found = await layoutFindings({
      'languages/csharp/language.yaml': csharpYaml(''),
      'languages/csharp/rules/dotnet-p.rule.md': rule('csharp/dotnet-p'),
    });
    assert.deepEqual(found, []);
  });

  it('should give every bundled language a prefix and a declared stack', async () => {
    const catalog = await loadBundledCatalog();
    const stacks = new Set(loadCatalogStandard(CATALOG_DIR)!.stacks.map(s => s.id));
    for (const lang of catalog.languages.values()) {
      assert.ok(lang.prefix, `${lang.id} has no prefix`);
      assert.ok(stacks.has(lang.stack ?? ''), `${lang.id}: stack ${lang.stack}`);
    }
  });
});

describe('catalog-symmetry from family data', () => {
  it('should see one concern under several names as one family', async () => {
    const catalog = await loadBundledCatalog();
    const standard = parseCatalogStandard(
      'families:\n  - id: package-manager\n    kind: rule\n' +
        '    members: [csharp/cs-nuget, python/py-packaging, react/react-npm, typescript/ts-npm]\n',
      'probe',
    );
    const languages = ['angular', 'csharp', 'python', 'react', 'typescript'];
    const details = declaredFindings(standard, catalog, languages).map(f => f.detail);
    assert.equal(details.length, 1, details.join('\n'));
    assert.match(details[0]!, /family 'package-manager'.*but not angular/);
  });

  it('should find every family complete in the bundled catalog', async () => {
    const catalog = await loadBundledCatalog();
    const found = runConformance(catalog, getAllTargets(), { ruleId: 'catalog-symmetry' });
    assert.deepEqual(
      found.map(f => f.detail),
      [],
    );
  });

  it('should still report a gap when absent names a language that has a member', async () => {
    const catalog = await loadBundledCatalog();
    const standard = parseCatalogStandard(
      'families:\n  - id: async\n    kind: rule\n' +
        '    members: [csharp/cs-async, python/py-async]\n' +
        '    absent:\n      python: x\n      react: x\n      angular: x\n',
      'probe',
    );
    const languages = ['angular', 'csharp', 'python', 'react', 'typescript'];
    const details = declaredFindings(standard, catalog, languages).map(f => f.detail);
    assert.ok(
      details.some(d => /but not typescript/.test(d)),
      details.join('\n'),
    );
    assert.ok(
      details.some(d => /absent lists python, which has a member/.test(d)),
      details.join('\n'),
    );
  });

  it('should treat a language the family marks absent as a deliberate gap', async () => {
    const catalog = await loadBundledCatalog();
    const standard = parseCatalogStandard(
      'families:\n  - id: package-manager\n    kind: rule\n' +
        '    members: [csharp/cs-nuget, python/py-packaging, react/react-npm, typescript/ts-npm]\n' +
        '    absent:\n      angular: ng-dependencies covers npm\n',
      'probe',
    );
    const languages = ['angular', 'csharp', 'python', 'react', 'typescript'];
    assert.deepEqual(declaredFindings(standard, catalog, languages), []);
  });
});
