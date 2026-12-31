# Contributing

## Set up the workspace

Use Node **24.11.0**, npm **11.6.1**, and Bun **1.3.5** as specified in
`package.json`. Install dependencies with `npm ci` from the repository root and
open that root folder in Cursor or VS Code.

Install the workspace's recommended **Biome** extension (`biomejs.biome`) and
**EditorConfig** extension (`editorconfig.editorconfig`). Select **Use Workspace
Version** when the editor asks which TypeScript version to use. Biome uses the
version installed in this repository, so editor formatting matches CI.

The shared `.vscode/settings.json` enables formatting on save and paste for
JavaScript, TypeScript, JSX/TSX, JSON/JSONC, and CSS. Saving explicitly also applies
Biome's safe lint fixes and organizes imports with the same Biome rule checked
by CI. The workspace uses the Biome-specific import action. The shared settings
select Biome for these
languages, so a globally installed formatter does not take over this workspace.
Markdown and YAML retain their own editor support; Biome does not own their
formatting here.

The workspace selects **Material Icon Theme** (`pkief.material-icon-theme`) for
folder and file icons, matching mobility. Install the recommended extension if
it is missing; the theme setting applies only to this workspace.

Optional recommendations adapted from the mobility workspace include path
completion, GitLens, GitHub Actions, YAML validation, and SVG preview. Each has a
use in this repository; Angular, Nx, Cucumber, and the mobility-specific tooling
are not needed here. Extension recommendations do not install extensions globally.

The **Run Task** menu exposes workspace checks, tests, and builds. The included
Extension Host launch configuration builds and opens the Cursor extension for
development with source maps and without minification. Use `npm run build:dev
--workspace cursor-digital-pet` for that build, or `npm run watch --workspace
cursor-digital-pet` to rebuild it on changes. Production and packaging retain
their minified build.

## Code conventions

`biome.json` is the source of truth for code style: two spaces, LF line endings,
120-column wrapping, double quotes, and semicolons only when needed. EditorConfig
also applies whitespace conventions in tools that do not use Biome. Do not
manually arrange code against the formatter.

- Write identifiers, comments, and repository documentation in English. Use
  `kebab-case` for files, `PascalCase` for types/classes, and `camelCase` for
  functions and variables. Use `SCREAMING_SNAKE_CASE` for fixed shared constants.
- Keep TypeScript strict. Prefer precise types and `unknown` at external
  boundaries; narrow values before use. Explicit `any`, unused imports/variables,
  `var`, loose equality, and type-only value imports are lint errors. Use `const`
  when a binding does not change and `import type` for type dependencies.
- Use package imports (`@jcendal/...`) across workspaces and relative imports
  within a workspace. Preserve explicit `.ts` extensions. Keep side effects at
  composition/entry points rather than in domain modules.
  Biome sorts imports by module source and imported names, merging compatible
  imports. Bare side-effect imports retain their order.
- Keep domain and application code independent of Cursor, OpenCode, and browser
  APIs. Use ports and adapters for host APIs and persistence. Extend existing
  shared modules rather than copying logic into each app.
- Keep user-facing copy in each package's `assets/i18n/en.json`, `ko.json`,
  `es.json`, and `gl.json`. Use a package-scoped `IntlModule` from
  `digital-pet-intl`; keep matching keys and `{name}` placeholders across all
  languages. Keep markup in renderers, not translation files. See
  [translation development](packages/digital-pet-intl/docs/translations.md) for the shared API and
  browser integration.
- Reuse shared CSS custom properties for colors and typography. Keep styles next
  to their view and preserve accessibility, keyboard interactions, reduced
  motion, and narrow-screen layouts.
- Add or update behavioral tests when logic changes. Keep tests in the affected
  workspace and use the existing Bun runner. Generated files and build output
  are not hand-authored sources.

Biome's recommended rules also report advisory warnings. Warnings remain visible
without blocking CI; configured errors and formatting differences block it. A
suppression must name one rule and explain the local exception. Do not disable
linting for entire browser sources.

## Browser scripts and styles

The shared views and web shell author styles in `.css` files and classic browser
scripts in `.browser.js` files. These are normal source files: Cursor can highlight
them and Biome can format and lint them. The browser scripts are plain JavaScript;
TypeScript checks the renderer imports, not the script bodies. Biome additionally
checks undeclared variables in these scripts. `acquireVsCodeApi` is supplied by
the editor host, and `createPanelHelpers` is composed with the Dex/History scripts.

Renderers import those assets as text:

```typescript
import styles from "./panel-styles.css" with { type: "text" }
import script from "./sidebar-client.browser.js" with { type: "text" }
```

Bun supports these imports in tests. esbuild embeds them in extension bundles;
the web Vite configuration translates them to raw imports. Web-only browser entry
points use normal module imports, and their CSS is processed by Vite. `types/web-assets.d.ts` supplies their TypeScript declarations; any new
workspace that consumes these renderers must include that file in its tsconfig.

Keep executable logic out of TypeScript template strings. A small renderer glue
string may call a browser initializer with JSON-serialized runtime configuration.
HTML templates remain in renderers: escape dynamic text with `escapeHtml`, escape
serialized JSON against script-tag termination, and use `textContent` when adding
user/catalog text to the DOM. Preserve existing CSP directives and script nonces.

## Validate changes

Run these commands from the repository root:

| Command | Purpose |
| --- | --- |
| `npm run format` | Format all configured source and editor files |
| `npm run format:check` | Check formatting without writing |
| `npm run lint` | Check code rules without writing |
| `npm run lint:fix` | Apply safe lint fixes; review the resulting diff |
| `npm run imports:fix` | Organize imports with the same rule used on save and in CI |
| `npm run typecheck` | Check TypeScript across the workspace |
| `npm run check` | Check format, lint, workspace dependencies, and types |
| `npm run test` | Run workspace unit tests |
| `npm run test:persistence` | Run OpenCode SQLite persistence tests |
| `npm run build` | Build OpenCode, Cursor, the web app, and the backend |
| `npm run validate` | Run checks, unit/persistence/importer tests, and builds together |
| `npm run validate:web` | Validate the web, backend, and their workspace dependencies |
| `npm run test:ci` | Verify affected-package selection and cache invalidation |
| `npm run test:routes --workspace @jcendal/web-digital-pet` | Audit every playable form, region and boss with three seeds after changing routes, stats or regional data. The regular suite samples every stage. |
| `npm run test:browser` | Build the web if needed, then run browser tests locally |
| `npm run test:browser:visual` | Generate the exhaustive theme screenshot tour for manual review |
| `npm run test:browser:webkit` | Run functional browser tests in WebKit with the iPhone device profile |
| `npm run test:assets` | Run the offline Python asset-importer tests |

The full validation also needs Python 3, Pillow and BeautifulSoup. Install the
pinned test dependencies in a virtual environment with
`python3 -m venv /tmp/digital-pet-python`, then activate it with
`source /tmp/digital-pet-python/bin/activate` and run
`python -m pip install -r scripts/requirements-tests.txt`.
These importer tests use local fixtures and do not download upstream resources.

For focused work, run `npm run test --workspace <package-name>` (direct execution)
or `npx turbo run test --filter=<package-name>` (cached execution).
Root check, test, and build commands use Turborepo. `npm run validate` still
validates every workspace, reusing successful results when inputs are unchanged.
In particular, changes to browser assets must pass both Bun tests and production
builds because both load the assets through different runtimes.

### Inspect web evolutions

Run `npm run web:evolutions` from the root and open [the local tree](http://127.0.0.1:5184/).
Vite watches the workspace sources. This developer view uses the Dex Color portraits,
regional hatch rules and current web evolution policy. It needs no save or login.
The header counts canonical forms and routes once. The index also lists each
regional version of the classic egg, with its own hatch links.

Search by either name or ID. Select a portrait to focus it or use **+** to expand
a branch in place. Drag the background to pan, use the zoom controls and click
the percentage to reset. The URL retains the selected lineage. Direct links such
as [Garurumon](http://127.0.0.1:5184/#4-046) prefer a shortest regional path.
The lower switch separates inactive references from active routes. Filters flag
stage skips, aliases and forms without a path from eggs. These are review leads.
Select a fusion parent or result to inspect the separate two-parent recipe in
the top bar. The filters also list fusion partners and exclusive results.
These recipes do not count as solo routes. Other acquisition methods such as
chests are outside the tree.

Choose [Full map](http://127.0.0.1:5184/?view=map) to display every form and
regional egg once, ordered by stage. Select a node to highlight its active links.
The bottom strip shortcuts lead to its immediate origins and evolutions. Dashed
lines skip a stage and amber lines require extra objectives. **Fit** shows the
whole map. Click the zoom percentage to return to the selection at full size.

The [web evolution audit](docs/design/web-evolution-audit/spec.md#evidence-and-reproduction)
includes offline Bun commands for rebuilding the form, link and balance reports
after changes to the catalog, web objectives or adventure generator.

### Incremental CI and task caching

Pull request CI always checks formatting, workspace boundaries, asset references,
release-script types, and the CI regression tests. It uses `turbo --affected` to
select workspace checks, unit/persistence tests, builds, and packaging. The base
and head revisions are explicit and the checkout includes full Git history.
A web-only change selects web and backend (the backend imports web transfer
contracts), but does not run OpenCode or Cursor tests. Changes to shared packages
select their transitive consumers. Root tooling, infrastructure, shared assets,
and dependency/configuration changes conservatively trigger broader validation.

`turbo.json` uses a scriptless `transit` task to include dependency sources in
cache keys without running unrelated tests or building source-only libraries.
Keep workspace dependencies accurate when adding cross-package imports. Declare
new root-level shared inputs in `globalDependencies` and build-time environment
variables in `env`; never pass all environment variables through to cached tasks.
`VOLTA_HOME` is passed through so subprocess tests that isolate `HOME` can still
find the pinned toolchain. Deployment commands and credentials stay outside Turbo.
Biome's environment-variable allowlist covers host runtime settings and GitHub/CDK
script inputs that are not inputs to cached tasks; it does not expose them to Turbo.

Local task results live in `.turbo/cache`. GitHub Actions restores this directory
with a cache separated by OS, architecture, pinned Node/Bun versions, and lockfile.
The external remote cache is disabled; no Vercel account or cache token is needed.
Cache misses run the task normally. Use `npx turbo run test --force` to rerun
tests regardless of cached results.

Browser tests run locally on demand with `npm run test:browser`; GitHub Actions
does not install browsers or run Playwright in PR validation or web releases.
Chromium runs up to four spec files in parallel, using half the available CPUs.
Tests within a file stay sequential because the service-worker scenarios share
server state. WebKit uses one worker. To debug a timing issue after building,
run `npm run test:browser:run --workspace @jcendal/web-digital-pet -- --workers=1`.
The normal command excludes the `@visual` screenshot tour. Captures are manual
review artifacts, not image-baseline assertions. Run `npm run test:browser:visual`
when comparing themes and layouts. The default browser is Chromium; an iPhone
user-agent test alone does not prove Safari compatibility. Install WebKit with
`npx playwright install webkit` before using `npm run test:browser:webkit`.
Direct Playwright commands can select individual specs; add `--grep-invert @visual`
when invoking the whole functional suite directly.
Local browser test results remain uncached so each requested run exercises the
browser; their web build can use the cache. CI retains checks, unit/persistence
tests and builds, and runs Python importer tests only when their scripts, data or
CI configuration change. Packaging remains outside Turbo and runs after the selected
checks, so npm lifecycle hooks cannot mutate manifests while other tasks are
reading them. Backend deployment validates web, backend and their dependencies
before deploying. Run focused browser tests locally for changes to browser flows.

## Shared editor files

Git tracks only the workspace's settings, extension recommendations, tasks,
launch configuration, and `.cursor/rules/`. Cursor hooks, local MCP configuration,
editor history, credentials, and personal state remain ignored. Shared agent
guidance lives in `AGENTS.md`; the Cursor rule points to the same conventions so
the two cannot develop different code standards.

## Documentation

Keep READMEs focused on the product, installation, and user controls. Place
implementation and maintenance guidance in `docs/` or this contribution guide.

- [Translation development](packages/digital-pet-intl/docs/translations.md)
- [World catalog and scenery](packages/digital-pet-fields/docs/catalog.md)
- [Web architecture](packages/web-digital-pet/docs/architecture.md)
- [Web caching](docs/web-caching.md)
- [Online services and battle recovery](docs/web-backend-service-design.md#live-battles-and-device-transfer)

## Tooling references

- [Biome editor integration](https://biomejs.dev/reference/vscode/)
- [Biome configuration](https://biomejs.dev/reference/configuration/)
- [esbuild text loader](https://esbuild.github.io/content-types/#text)

### Web-only publication

When shared code supports a web feature and the other products should keep their
current releases, apply the `release:web-only` label to the pull request before
merging. This limits publication to the web and backend workflow. Affected
packages still run their normal CI checks. The planner rejects this label if
the pull request directly modifies Cursor or OpenCode packages.
