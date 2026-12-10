#!/usr/bin/env bash
set -u
core=$(cd packages/nitro-links && bun -e "console.log(require('path').dirname(require.resolve('nitro-core/package.json')))" 2>/dev/null)
if [ -z "$core" ] || [ ! -d "$core" ]; then core=$(find node_modules -maxdepth 3 -type d -name nitro-core | head -n1); fi
echo "nitro-core dir: $core"
[ -d "$core" ] || { echo 'HARNESS: nitro-core not found'; exit 2; }
kt=$(grep -rl --include='*.kt' '^package com.margelo.nitro.core' "$core" 2>/dev/null)
echo "kotlin files in com.margelo.nitro.core: $(echo "$kt" | grep -c . )"
[ -n "$kt" ] || { echo 'HARNESS: no Kotlin sources shipped'; exit 2; }
echo '--- Kotlin invoke declarations'
grep -nE 'fun .*invoke' $kt | tee "$EVIDENCE_DIR/kotlin-invoke.txt" | head -n 20
echo '--- Kotlin Callback interface'
grep -nE 'interface Callback|Arity1|fun callAndForget|class CxxCallback' $kt | head -n 20
rc=0
if grep -qE 'operator fun .*invoke' $kt; then echo 'PASS kotlin: operator invoke exists in com.margelo.nitro.core'; else echo 'FAIL kotlin: no operator invoke in com.margelo.nitro.core (HybridLinking.kt imports com.margelo.nitro.core.invoke)'; rc=1; fi
sw=$(grep -rlE --include='*.swift' 'protocol Callback|func callAndForget' "$core" 2>/dev/null)
echo '--- Swift callAndForget'
grep -nE 'protocol Callback|func callAndForget|func __nitroCallAndForget' $sw 2>/dev/null | head -n 20
if [ -z "$sw" ]; then echo 'HARNESS: no Swift sources shipped'; exit 2; fi
if grep -qE 'func callAndForget' $sw; then echo 'PASS swift: callAndForget exists'; else echo 'FAIL swift: no callAndForget on Callback'; rc=1; fi
exit $rc
