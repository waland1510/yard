# Rust deduction pilot

This experiment compares a Rust/WebAssembly port of Mr. X’s possible-position calculation with Yard’s existing TypeScript deduction engine. It uses Yard’s board graph and deterministic game histories. The production frontend and backend continue to use the TypeScript engine.

## Build and run

Run these commands from the repository root with Bun, a current stable Rust toolchain, and the pinned `wasm-bindgen` CLI. The CLI version must match the crate version in `Cargo.toml`. The pilot was tested with Bun 1.2.1 and Rust 1.100.0.

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version '=0.2.129' --locked

cargo build --locked --release --target wasm32-unknown-unknown \
  --manifest-path experiments/rust-deduction/Cargo.toml
wasm-bindgen --target nodejs --out-dir experiments/rust-deduction/pkg \
  experiments/rust-deduction/target/wasm32-unknown-unknown/release/yard_deduction.wasm

bun experiments/rust-deduction/pilot.ts verify
bun experiments/rust-deduction/pilot.ts bench
```

The build writes local artifacts to `target/` and `pkg/` inside the experiment directory. Both are ignored by Git.

## What the checks measure

`verify` compares possible positions, their order, the order of weighted nodes, and expected errors against TypeScript. Weight differences must be within `1e-12` absolute tolerance. The cases cover seeded histories and targeted cases for reveals, double moves, secret tickets, and custom flee priors.

`bench` uses successful seeded histories from the opening through the late game. It warms up both implementations, alternates execution order across seven passes over the same cases, and reports median microseconds per call. The WebAssembly measurement includes preparing arrays for the JS-to-Wasm call, JSON encoding and decoding, and rebuilding the TypeScript `Set` and `Map`. Both timers exclude initial board preparation and Wasm module loading.

This measures repeated deduction calls in desktop Bun with Node.js bindings. It leaves browser startup, mobile performance, and the effect on gameplay outside the measurement.

## Results

- Rust/Wasm matched all 1,169 cases, including both expected errors. The maximum observed weight difference was zero.
- `rust-anything` recorded the 17 named TypeScript cases and replayed all 17 successfully against Wasm.
- Across three benchmark runs on macOS arm64, the median time per call was 747–813 µs for TypeScript and 167–168 µs for Rust/Wasm with JSON conversion, a 4.4–4.9× speedup on these cases.
- The generated Wasm binary was 212 kB, or about 75 kB gzipped, before adding the JavaScript bindings.

## Replay with rust-anything

With `rust-anything` 2.1.0 installed, run the recorder and replay from the repository root. The cases and replay report are written to a temporary directory.

```sh
pilot_dir=$(mktemp -d)
pilot_script="$PWD/experiments/rust-deduction/pilot.ts"
bun "$pilot_script" fixtures > "$pilot_dir/fixtures.jsonl"
rust-anything app record "$pilot_dir" --name yard-deduction \
  --inputs "$pilot_dir/fixtures.jsonl" --no-traps --float-tolerance 1e-12 \
  -- bun "$pilot_script" reference
rust-anything app replay "$pilot_dir" --build "bun \"$pilot_script\" wasm"
```
