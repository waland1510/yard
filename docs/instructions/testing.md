# Testing Standards

## Framework

- **Unit tests**: Vitest + React Testing Library (all apps)
- **Mocking**: `vi.fn()`, `vi.spyOn()`, `vi.mock()` — `vi`, `describe`, `it`, `expect` are globals, no import needed
- **E2E**: none — the e2e projects were removed; cover flows with unit and integration tests

## Test Naming

Pattern: `<unit>_<scenario>_<expected>`

Examples:
- `deductionEngine_afterReveal_narrowsPossiblePositions`
- `gameStore_onDetectiveMoved_updatesPlayerPosition`
- `moveValidator_withExpiredTicket_returnsInvalid`

## What to Test

| Type | Target | Tools |
|------|--------|-------|
| Unit | Deduction engine, move validator, store actions | Vitest |
| Component | HUD panels, overlays | React Testing Library |
| Integration | Store + deduction engine together | Vitest |

## Deduction Engine Tests (Critical)

The deduction engine must have tests for:
- All reveal rounds (positions where Mr. X is shown)
- Move filtering per transport type
- Impossible position elimination
- Edge cases: double moves, secret moves

## React Testing Library

- Query by role first (`getByRole`), then label, then `data-testid`.
- Never query by class name or CSS selector.
- Use `userEvent` for interactions, not `fireEvent`.
- Wrap async state updates in `act()` or `waitFor()`.

## Coverage Targets

| Area | Target |
|------|--------|
| `shared-utils` | ≥ 90% |
| `core/` (deduction, validator) | ≥ 85% |
| `stores/` | ≥ 75% |
| `hud/` components | ≥ 60% |

## Commands

```bash
bun nx test frontend-pixi            # run all tests
bun nx test frontend-pixi --watch    # watch mode
bun nx test shared-utils             # shared logic tests
```
