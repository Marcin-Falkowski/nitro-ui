# Typed reconciler experiment

Does `react-reconciler` get faster when Static Hermes compiles it with type information?

A release build compiles the framework, including `react-reconciler`, to native code with `shermes`, without
types. This experiment ports a slice of the reconciler to typed classes and measures it in the same setup:
the reconciler as a native unit, the app as untyped bytecode, both in one Hermes runtime.

## Layout

- `variants/`: one reconciler slice per folder. Each exports `jsx`, `createRoot`, `render`, `useState`,
  `useMemo`. Names and structure follow react-reconciler 0.34.
- `app/main.js`: untyped components, a correctness check against a real host tree, and four scenarios
  (mount, update all items, update one item, reorder a keyed list) over 1,000 list items.
- `hermesTypes.mjs`: Rolldown plugin that carries TypeScript annotations through bundling as Flow
  annotations, which is what `shermes -typed -parse-flow` reads.
- `host.cpp`: loads the native unit with `evaluateSHUnit`, then runs the app bytecode.
- `bench.mjs`: builds every variant and configuration, checks that all of them perform the same host
  operations, and prints median and fastest times.

## Running

```sh
git submodule update --init packages/nitro-hermes/hermes
bun install
./experiments/typed-reconciler/build-hermes.sh /tmp/hermes-typed-build
HERMES_BUILD=/tmp/hermes-typed-build node experiments/typed-reconciler/bench.mjs --configs untyped,typed,typed+inline-loads+inline-number-stores
```

`untyped` is what ships today. `typed` adds `-typed -parse-flow`. Two suffixes rewrite the generated C to
stand in for changes to Hermes' C backend:

- `+inline-loads` calls `_sh_prload_inline`, which Hermes ships but its backend does not emit.
- `+inline-number-stores` stores numbers and booleans into indirect slots without a call. Those slots never
  hold a pointer, so they need no write barrier.

## Notes

- The variants use `any` for elements, props, component functions and host instances, as React's Flow
  types do, and avoid syntax Hermes typed mode rejects. They do not follow the repository's TypeScript rules.
- Hermes stores six properties inline per object (`HERMESVM_DIRECT_PROPERTY_SLOTS`). A fiber has 22 fields,
  so field order matters: see `01-hot-fields-first`.
- Results are in `results/`. Times are from a Mac, not a device.
