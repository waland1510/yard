# TypeScript Standards

## Strict Mode

All packages use `strict: true`. Never use `any` — use `unknown` and narrow, or define the proper type.

## Naming

- Files: `kebab-case.ts`
- React components: `PascalCase.tsx`
- Functions/variables: `camelCase`
- Types/interfaces: `PascalCase`
- Constants: `SCREAMING_SNAKE_CASE`

## Async

- Always `await` — never `.then()` chains for sequential logic.
- Never use `Promise.resolve()` as a no-op delay.
- Prefer `async/await` in Zustand actions.

## Imports

- Use path aliases defined in `tsconfig.base.json` (e.g., `@yard/shared-utils`).
- No circular imports between layers. Render imports from core/stores; core/stores do not import from render.

## Non-Negotiable Rules

- No `console.log` in committed code — use structured logging or remove.
- No `// TODO` comments without an issue reference.
- No `@ts-ignore` — fix the type error instead.
- Prefer `const` over `let`; never `var`.
- Destructure function parameters when they come from a known type.

## Types vs Interfaces

- Use `interface` for object shapes that may be extended.
- Use `type` for unions, intersections, and mapped types.
- Export all shared types from `shared-utils`.

## Lint and Format

Biome does both, configured in `biome.json`. CI runs it over the whole repo and fails on any diagnostic, warnings included.

- After editing, run `bun run fix`. It formats, sorts imports and applies safe fixes. Claude Code does this per file through a hook; other agents run it themselves.
- Before committing, `bun run check` must pass. The pre-commit hook runs it on staged files.
- Fix a finding in the code. Add `// biome-ignore <rule>: <reason>` only when the fix would change behaviour or layout, and say why in the reason.
- Do not relax `biome.json` to get a change through. Changing a rule is a decision for a human.
- The layer contracts in `react-three.md` are enforced as import restrictions, and import cycles are errors.

## Type Checking

The `typecheck` targets run `bun check`, the type checker built into Bun. It reads the same `tsconfig` files and reports the same errors as `tsc`.

- `bun check` is the type checker; `bun run check` is Biome. The targets pass `--no-script` so the type checker runs and not the Biome script.
- The `typescript` package stays installed because Nx and the `shared-utils` build load it as a library. Do not call its `tsc` for type checking.

## Dependencies

`bunfig.toml` sets `minimumReleaseAge = "3d"`: `bun add` and `bun update` skip any version published in the last three days. Installs from the committed `bun.lock` are not affected.

- If you need a newer version, for example a security fix released today, say so and let a human decide. Do not lower the setting or pass `--minimum-release-age=0` on your own.
- CI and the deploys install with `--frozen-lockfile --ignore-scripts`. Commit `bun.lock` with every `package.json` change.

## Commands

```bash
bun nx typecheck frontend   # bun check on the app and spec configs
bun run fix                      # Biome: format, sort imports, apply safe fixes
bun run check                    # Biome: what CI enforces
bun nx lint frontend        # the same check for one project
```
