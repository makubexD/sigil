---
name: cs-release
description: "Prepare a .NET release — verify quality gates, generate a changelog from git log, and propose a version bump with SemVer classification"
allowed-tools: "Read Bash Grep Glob"
---

## When to Use

Run manually via `/cs-release <version>` before cutting a release tag — e.g. "prepare a release", "cut version 2.1.0". Pass the target version number as the argument; omit it to get a suggested bump from recent commits. Does not tag, push, or publish — produces a checklist and changelog draft for human review.

**Arguments:** <version> (e.g. 2.1.0)

# Release Preparation

**Target version:** the request you were given

> This skill is **user-invoked only** (`disable-model-invocation: true`). It prepares
> the release but does **not** create a tag, push to remote, or publish to a registry.
> All final actions require human confirmation.

## Step 1 — Verify quality gates

Discover and run the project's full quality gate:

```bash
# Check for a build orchestrator (build.ps1, Nuke, Cake, justfile, Makefile)
# Fallback: run the standard triple gate
dotnet format --verify-no-changes
dotnet build -warnaserror --no-restore
dotnet test --no-build
```

**If any gate fails: stop and report.** Do not proceed — a release with failing gates is blocked.

## Step 2 — Check the working tree

```bash
git status --porcelain
git stash list
```

If there are uncommitted changes or stashes, **report and stop** — a release must be cut from a
clean working tree.

Note the current branch and whether it is ahead of or behind the remote:
```bash
git log --oneline origin/main..HEAD
```

## Step 3 — Determine the version

**If `the request you were given` is provided:** use that as the target version.

**If `the request you were given` is empty:**
1. Read the current version from `Directory.Build.props`, `Directory.Packages.props`, or the library
   `.csproj` (`<Version>`, `<VersionPrefix>`, or `<AssemblyVersion>`).
2. Read recent commits (Step 4) and suggest a version bump:
   - Any `feat:` commit → **minor** bump (`X.Y+1.0`).
   - Only `fix:` / `refactor:` / `chore:` / `perf:` commits → **patch** bump (`X.Y.Z+1`).
   - A commit body containing `BREAKING CHANGE:` → **major** bump (`X+1.0.0`).
   - A `cs-api-compat-reviewer` report with Breaking-tier findings → **major** bump regardless.
Ask the user to confirm the version before proceeding.

## Step 4 — Generate changelog

```bash
git log $(git describe --tags --abbrev=0)..HEAD --oneline --no-merges
```

If no tag exists, use: `git log --oneline --no-merges`.

Group commits by type and produce a changelog section:

```markdown
## [<version>] — <today's date>

### ⚠️ Breaking Changes
- <summary of BREAKING CHANGE commits or cs-api-compat-reviewer Breaking findings>

### Features
- <summary of feat: commits>

### Bug Fixes
- <summary of fix: commits>

### Performance
- <summary of perf: commits>

### Refactoring / Other
- <refactor, chore, docs, ci, test commits>
```

Omit sections with no entries.

## Step 5 — Check API compatibility

If a `cs-api-compat-reviewer` report was produced for this branch, include its SemVer recommendation
and confirm it matches the proposed version bump. If not, suggest running it:
```
Note: cs-api-compat-reviewer was not run. For library packages, run it before releasing to confirm
no unintentional breaking changes.
```

## Output Release Checklist

```
## Release Checklist — v<version>

### Quality gates
✅ format passed  /  ✅ build passed  /  ✅ tests passed (<N> tests, <coverage>%)

### Working tree
✅ clean  /  ❌ uncommitted changes — resolve before releasing

### Version
Current: <current-version>
Proposed: <target-version>
Bump type: <major / minor / patch>
API compat: <cs-api-compat-reviewer SemVer recommendation, or "not run">

### Changelog draft
<markdown changelog section from Step 4>

### Next steps (human action required)
1. Review and edit the changelog above; paste into CHANGELOG.md.
2. Update `<Version>` in `Directory.Build.props` (or the library `.csproj`) to `<target-version>`.
3. Commit: `git commit -m "chore: release v<target-version>"`
4. Tag:    `git tag -a v<target-version> -m "Release v<target-version>"`
5. Push:   `git push origin main --tags`
6. Pack:   `dotnet pack -c Release -o ./artifacts`
7. Publish (if applicable):
           `dotnet nuget push ./artifacts/*.nupkg --api-key "$NUGET_API_KEY" --source https://api.nuget.org/v3/index.json`
           `dotnet nuget push ./artifacts/*.snupkg --api-key "$NUGET_API_KEY" --source https://api.nuget.org/v3/index.json`
```

---

## Coding guidelines to apply

### Conventions (.NET / C#)

- `<Nullable>enable</Nullable>` in every project, and every public member annotated. No `dynamic` or bare
  `object`: use a generic or an interface, and narrow with a pattern match.
- Absence is `T?`, never a sentinel (`""`, `-1`). No `#nullable disable`; a `#pragma warning disable CSnnnn` names
  the code and gives the reason.
- A value object or DTO is a `record` (`readonly record struct` on a hot path), with invariants checked in the
  constructor or a factory.
- `interface` for a contract; an abstract base class only to share implementation.
- No mutable `static` field, service locator or `static class` used as a singleton repository.
- File-scoped namespaces; one public type per file, named after it.
- Return `IReadOnlyList<T>` or `IReadOnlyDictionary<K, V>`, not the mutable collection.
- `var` only when the right-hand side shows the type.
- A `switch` expression over a long `if` or `is` chain.
- Every `IDisposable` is in a `using` declaration or statement.
- No empty `catch`; rethrow with `throw;`, never `throw ex;`. An expected outcome is a return value, not an
  exception. No `Thread.Sleep`: `Task.Delay` with a `CancellationToken`.
- Names: `PascalCase` types and public members, `IPascalCase` interfaces, `_camelCase` private fields, `camelCase`
  locals and parameters; an async method ends in `Async`.

### NuGet (.NET / C#)

## Central Package Management (CPM)
Manage all package versions in one place with Central Package Management. This eliminates version
drift across projects in a multi-project solution.

**`Directory.Packages.props`** (solution root):
```xml
<Project>
  <PropertyGroup>
    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
    <!-- Pin transitive deps you want to control -->
    <!-- <CentralPackageTransitivePinningEnabled>true</CentralPackageTransitivePinningEnabled> -->
  </PropertyGroup>
  <ItemGroup>
    <PackageVersion Include="xunit" Version="2.9.3" />
    <PackageVersion Include="Moq" Version="4.20.72" />
    <PackageVersion Include="Serilog" Version="4.2.0" />
  </ItemGroup>
</Project>
```

**Per-project `.csproj`** — version attribute is **omitted**; it is inherited from CPM:
```xml
<PackageReference Include="Serilog" />
```

If a project must override a version (rare, documented exception), use `VersionOverride` and add a
comment explaining why.

## Lock Files — Reproducible Restores
Enable `packages.lock.json` so every restore is reproducible:

```xml
<!-- Directory.Build.props -->
<PropertyGroup>
    <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
</PropertyGroup>
```

Commit `packages.lock.json` to version control. Regenerate it with:
```bash
dotnet restore --force-evaluate   # recalculate all package versions
```

In CI, pass `--locked-mode` to fail fast on lock-file drift:
```bash
dotnet restore --locked-mode
```

## Package Source Mapping (Supply-Chain Defense)
Map each package to an allowed feed in `nuget.config` — this prevents **dependency confusion
attacks** where a malicious package with the same name as an internal package is published to
`nuget.org` and pulled in ahead of your private feed.

```xml
<!-- nuget.config -->
<configuration>
  <packageSources>
    <add key="nuget.org"   value="https://api.nuget.org/v3/index.json" />
    <add key="my-private"  value="https://pkgs.dev.azure.com/my-org/_packaging/my-feed/nuget/v3/index.json" />
  </packageSources>
  <packageSourceMapping>
    <!-- All packages from my-private feed come only from my-private -->
    <packageSource key="my-private">
      <package pattern="MyOrg.*" />
    </packageSource>
    <!-- Everything else must come from nuget.org -->
    <packageSource key="nuget.org">
      <package pattern="*" />
    </packageSource>
  </packageSourceMapping>
</configuration>
```

**Never commit feed credentials** in `nuget.config`. Use `nuget.config` for source URLs and mapping
only; inject credentials via environment variables (Azure Pipelines, GitHub Actions secrets) or
`dotnet nuget add source … --username … --password … --store-password-in-clear-text`.

## NuGet Audit
Enable `<NuGetAudit>` so `dotnet restore` warns on packages with known CVEs:

```xml
<!-- Directory.Build.props -->
<PropertyGroup>
    <NuGetAudit>true</NuGetAudit>
    <NuGetAuditMode>all</NuGetAuditMode>       <!-- include transitive deps -->
    <NuGetAuditLevel>moderate</NuGetAuditLevel> <!-- Moderate, High, Critical -->
</PropertyGroup>
```

Run an explicit audit in CI:
```bash
dotnet list package --vulnerable --include-transitive
```

## Package Signing and Trusted Signers
Prefer packages that are **author-signed** and have a repository signature from `nuget.org`. For
regulated environments, enforce signature verification in `nuget.config`:

```xml
<configuration>
  <trustedSigners>
    <repository name="nuget.org" serviceIndex="https://api.nuget.org/v3/index.json">
      <certificate fingerprint="…" hashAlgorithm="SHA256" allowUntrustedRoot="false" />
    </repository>
  </trustedSigners>
</configuration>
```

## `PrivateAssets` and `IncludeAssets`
Control what flows to downstream consumers of your package:

```xml
<!-- Analyzer / build-only — never shipped as a transitive dependency -->
<PackageReference Include="Roslynator.Analyzers" Version="4.12.9">
    <PrivateAssets>all</PrivateAssets>
    <IncludeAssets>runtime; build; native; contentfiles; analyzers</IncludeAssets>
</PackageReference>
```

This is essential for analyzer and source-generator packages; if `PrivateAssets` is omitted,
the analyzer becomes a transitive dependency of every consumer of your library.

## Deterministic Builds and SourceLink
For library packages, enable deterministic builds and SourceLink so consumers can debug into
your source:

```xml
<!-- Directory.Build.props -->
<PropertyGroup>
    <Deterministic>true</Deterministic>
    <ContinuousIntegrationBuild Condition="'$(CI)' == 'true'">true</ContinuousIntegrationBuild>
    <PublishRepositoryUrl>true</PublishRepositoryUrl>
    <EmbedUntrackedSources>true</EmbedUntrackedSources>
    <!-- SourceLink for GitHub, Azure DevOps, GitLab, etc. -->
</PropertyGroup>
```

Emit symbol packages (`.snupkg`) alongside `.nupkg` so the NuGet symbol server can serve PDBs:
```bash
dotnet pack -p:SymbolPackageFormat=snupkg --include-symbols
```

## Packing and Publishing
Use `dotnet pack` and `dotnet nuget push` — do not use the `NuGet.exe` CLI for new projects.
Never store the push API key in committed files; inject via environment variable:

```bash
dotnet nuget push ./bin/Release/*.nupkg \
    --api-key "$NUGET_API_KEY" \
    --source https://api.nuget.org/v3/index.json
```

See `cs-security` for the full secrets invariant and `cs-release` skill for the end-to-end
release checklist.
