# heuristic-rs

Pilot Rust port of `apps/backend/src/app/helpers/heuristic-core.ts` (`rankDetectiveMoves`:
candidate building plus heuristic ranking for one detective), bridged with napi-rs. Scaffolded
by [rust-anything](https://github.com/erkamyaman/rust-anything) 2.1.0; `src/port.rs` is
hand-written, `src/port/graph.rs` is generated from `mapData`.

Only the offline eval uses it, as the opt-in `rust` arm. The server never loads it.

## Loop

Run from the repo root. Needs a Rust toolchain and `cargo install rust-anything`.

```sh
CRATE=$PWD/apps/backend/rust/heuristic-rs

bun run apps/backend/rust/heuristic-rs/export-graph.ts          # after any mapData change
bun build apps/backend/src/app/helpers/heuristic-core.ts --target node --format esm \
  --outfile $CRATE/target/original/heuristic-core.mjs
bun run apps/backend/rust/heuristic-rs/capture-inputs.ts $CRATE/target/inputs.jsonl 4 250

rust-anything record $CRATE --count 100 --inputs $CRATE/target/inputs.jsonl \
  --module $CRATE/target/original/heuristic-core.mjs           # what the TS code does
rust-anything build $CRATE                                      # heuristic_rs.node
rust-anything diff $CRATE                                       # recorded cases against Rust
rust-anything gate $CRATE                                       # fmt, clippy, tests, diff

bun nx eval backend --args="--games 200 --arms heuristic,rust --concurrency 1"
```

A wider check than the committed cases, with timing:

```sh
bun run apps/backend/rust/heuristic-rs/capture-inputs.ts $CRATE/target/big-inputs.jsonl 200 20000
node $CRATE/compare.mjs $CRATE/target/original/heuristic-core.mjs $CRATE/target/big-inputs.jsonl
```

## Things that differ from the tool's defaults

- `record` cannot import the TypeScript source here (path alias, type-only imports), so it
  records from a Bun-built bundle via `--module`. `rust-anything bench` has no such option
  and does not run in this repo; use `compare.mjs`.
- `rust-anything profile` fails on Node 22: it passes `--cpu-prof` through `NODE_OPTIONS`,
  which Node rejects. Run `node --cpu-prof` on a bundled workload instead.
- Pass the crate as an absolute path: `build` fails on a relative one.
- `index.cjs` uses a binary wire that fails under Bun 1.2.1 ("wire data ended early") and
  works under Node. `apps/backend/src/eval/rust-heuristic.ts` calls the `.node` file with
  JSON instead.
- `rust-anything.json` stores an absolute `root`; fix it up after moving the checkout.
- `rankDetectiveMoves` rejects malformed input with one `TypeError` on both sides, so the
  tool's generated (deliberately ill-typed) cases compare like for like.
