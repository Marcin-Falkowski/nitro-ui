// Build and time reconciler variants the way a release build runs them: the reconciler as a native
// Static Hermes unit, the app as untyped bytecode, both in one Hermes runtime.
//
//   HERMES_BUILD=<cmake build dir> node bench.mjs [--variants 00,01] [--configs untyped,typed] [--runs 5] [--scale 1]
//
// Configs: `untyped` and `typed` compile the reconciler with shermes to C. The suffixes `+inline-loads` and
// `+inline-number-stores` rewrite the generated C to stand in for Hermes backend changes. `bytecode-untyped` and `bytecode-typed` compile
// the reconciler with hermesc instead.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hermesTypes } from './hermesTypes.mjs'
import { build } from './rolldown.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const hermesSource = process.env.HERMES_SRC ?? join(here, '../../packages/nitro-hermes/hermes')
const hermesBuild = process.env.HERMES_BUILD
if (hermesBuild === undefined) throw new Error('Set HERMES_BUILD to a Hermes CMake build directory. See README.md.')

function option(name, fallback) {
  const at = process.argv.indexOf(`--${name}`)
  return at < 0 ? fallback : process.argv[at + 1]
}
const allVariants = readdirSync(join(here, 'variants')).sort()
const variants = option('variants', allVariants.join(',')).split(',').map((prefix) => {
  const match = allVariants.find((name) => name.startsWith(prefix))
  if (match === undefined) throw new Error(`No variant starts with ${prefix}`)
  return match
})
const configs = option('configs', 'untyped,typed').split(',')
const runs = Number(option('runs', '5'))
const scale = option('scale', '1')

// Same flags as packages/bundler/src/release.ts.
const compilerFlags = ['-O', '-g0', '-Xes6-block-scoping', '-Xasync-generators']
const typedFlags = ['-typed', '-parse-flow']
const includes = [`-I${join(hermesBuild, 'lib/config')}`, `-I${join(hermesSource, 'include')}`]
const hostIncludes = [`-I${join(hermesSource, 'API')}`, `-I${join(hermesSource, 'API/jsi')}`, `-I${join(hermesSource, 'public')}`, ...includes]
const vmLibraries = [join(hermesBuild, 'lib/libhermesvm_a.a'), join(hermesBuild, 'jsi/libjsi.a'), '-framework', 'CoreFoundation', '-framework', 'Foundation']

function run(command, args) {
  return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 })
}

/** Bundle the app with one reconciler variant: the reconciler in its own chunk, like the static framework. */
async function bundle(variant, typed, directory) {
  const reconciler = join(here, 'variants', variant, 'index.ts')
  const result = await build({
    input: join(here, 'app/main.js'),
    write: false,
    platform: 'neutral',
    logLevel: 'silent',
    plugins: [
      { name: 'reconciler-variant', resolveId: (source) => (source === '#reconciler' ? reconciler : null) },
      typed ? hermesTypes({ include: { test: (id) => id === reconciler } }) : null,
    ],
    output: {
      format: 'cjs',
      entryFileNames: 'app.js',
      chunkFileNames: '[name].js',
      codeSplitting: { groups: [{ name: 'reconciler', test: (id) => id === reconciler }] },
      minifyInternalExports: false,
    },
  })
  const chunks = result.output.filter((output) => output.type === 'chunk')
  const factory = (chunk) => `${JSON.stringify(`./${chunk.fileName}`)}: function (require, module, exports) {\n${chunk.code}\n}`
  const reconcilerChunks = chunks.filter((chunk) => !chunk.isEntry)
  const appChunks = chunks.filter((chunk) => chunk.isEntry)
  writeFileSync(join(directory, 'reconciler.js'), `globalThis.__reconcilerChunks = {${reconcilerChunks.map(factory).join(',\n')}};\n`)
  writeFileSync(join(directory, 'app.js'), `(function () {
  const factories = Object.assign({}, globalThis.__reconcilerChunks, {${appChunks.map(factory).join(',\n')}})
  const cache = {}
  function require(id) {
    if (cache[id]) return cache[id].exports
    const module = cache[id] = { exports: {} }
    factories[id](require, module, module.exports)
    return module.exports
  }
  require('./app.js')
})();\n`)
}

/** Build one configuration and return the command that runs it. */
async function prepare(variant, config) {
  const [base, ...patches] = config.split('+')
  const bytecode = base.startsWith('bytecode-')
  const typed = base.endsWith('typed') && !base.endsWith('untyped')
  const directory = join(here, 'out', variant, config)
  mkdirSync(directory, { recursive: true })
  await bundle(variant, typed, directory)
  const hermesc = join(hermesBuild, 'bin/hermesc')
  const shermes = join(hermesBuild, 'bin/shermes')
  const unitFlags = typed ? [...compilerFlags, ...typedFlags] : compilerFlags
  run(hermesc, [...compilerFlags, '-emit-binary', '-out', join(directory, 'app.hbc'), join(directory, 'app.js')])
  const host = join(directory, 'host')
  const hostFlags = ['-std=c++17', '-O2', ...hostIncludes, join(here, 'host.cpp')]
  if (bytecode) {
    run(hermesc, [...unitFlags, '-w', '-emit-binary', '-out', join(directory, 'reconciler.hbc'), join(directory, 'reconciler.js')])
    run('clang++', [...hostFlags, ...vmLibraries, '-o', host])
    return [host, `--global=SCALE=${scale}`, join(directory, 'reconciler.hbc'), join(directory, 'app.hbc')]
  }
  const unit = join(directory, 'reconciler.c')
  run(shermes, [...unitFlags, '-w', '-emit-c', '-exported-unit=recon', '-o', unit, join(directory, 'reconciler.js')])
  let code = readFileSync(unit, 'utf8')
  for (const patch of patches) {
    if (patch === 'inline-loads') {
      // Hermes ships `_sh_prload_inline`, which reads indirect slots without a call, but its C backend emits
      // `_sh_prload`. This stands in for changing that line in lib/BCGen/SH/SH.cpp.
      code = code.replaceAll('_sh_prload(shr,', '_sh_prload_inline(shr,')
    } else if (patch === 'inline-number-stores') {
      // Hermes stores a number or boolean into one of the six direct slots inline, and calls
      // `_sh_prstore_indirect` for the rest. A slot typed as a number never holds a pointer, so it needs no
      // write barrier and the indirect store can be inline too. Only valid without HERMESVM_BOXED_DOUBLES.
      code = code.replaceAll('_sh_prstore_number(shr,', '_nitro_prstore_primitive(shr,').replaceAll('_sh_prstore_bool(shr,', '_nitro_prstore_primitive(shr,')
      code = `#include "hermes/VM/static_h.h"
#ifdef HERMESVM_BOXED_DOUBLES
#error "inline-number-stores needs unboxed doubles"
#endif
static inline void _nitro_prstore_primitive(SHRuntime *shr, SHLegacyValue *target, uint32_t propIndex, SHLegacyValue *value) {
  if (propIndex < HERMESVM_DIRECT_PROPERTY_SLOTS) {
    ((SHJSObjectAndDirectProps *)_sh_ljs_get_pointer(*target))->directProps[propIndex] = *value;
  } else {
    SHCompressedPointer propStoragePtr = {.raw = ((SHJSObject *)_sh_ljs_get_pointer(*target))->propStorage};
    SHArrayStorageSmall *propStorage = (SHArrayStorageSmall *)_sh_cp_decode_non_null(shr, propStoragePtr);
    propStorage->storage[propIndex - HERMESVM_DIRECT_PROPERTY_SLOTS] = *value;
  }
}
${code}`
    } else {
      throw new Error(`Unknown patch ${patch}`)
    }
  }
  writeFileSync(unit, code)
  const object = join(directory, 'reconciler.o')
  run('cc', [unit, '-c', '-O2', ...includes, '-DNDEBUG', '-fno-strict-aliasing', '-fno-strict-overflow', '-o', object])
  run('clang++', [...hostFlags, '-DNATIVE_UNIT', object, ...vmLibraries, '-o', host])
  return [host, `--global=SCALE=${scale}`, join(directory, 'app.hbc')]
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

// Build everything first, then interleave the runs, so a change in machine load hits every configuration.
const prepared = []
for (const variant of variants) {
  for (const config of configs) prepared.push({ variant: variant, config: config, command: await prepare(variant, config), times: new Map() })
}
const checksums = new Map()
for (let i = 0; i < runs; i++) {
  for (const { variant, config, command, times } of prepared) {
    const [executable, ...args] = command
    const lines = run(executable, args).trim().split('\n')
    if (!lines[0].startsWith('check\tok')) throw new Error(`${variant} ${config}: correctness check failed: ${lines[0]}`)
    for (const line of lines.slice(1)) {
      const [scenario, ms, checksum] = line.split('\t')
      times.set(scenario, [...(times.get(scenario) ?? []), Number(ms)])
      const expected = checksums.get(scenario) ?? checksum
      checksums.set(scenario, expected)
      if (checksum !== expected) throw new Error(`${variant} ${config}: ${scenario} produced different host operations`)
    }
  }
  console.error(`round ${i + 1}/${runs} done`)
}

// Median, with the fastest run in brackets: on a busy machine the minimum is the steadier number.
const scenarios = [...checksums.keys()]
const baseline = prepared[0].times
console.log(['variant', 'config', ...scenarios].join('\t'))
for (const { variant, config, times } of prepared) {
  const cells = scenarios.map((scenario) => {
    const values = times.get(scenario)
    const speedup = median(baseline.get(scenario)) / median(values)
    return `${median(values)} [${Math.min(...values)}] ${speedup.toFixed(2)}x`
  })
  console.log([variant, config, ...cells].join('\t'))
}
