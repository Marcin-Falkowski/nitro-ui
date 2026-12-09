set -e
bun -e 'const p="apps/widgets-example/package.json";const j=await Bun.file(p).json();j.dependencies["nitro-links"]="workspace:*";await Bun.write(p,JSON.stringify(j,null,2)+"\n")'
bun install --ignore-scripts > "${EVIDENCE_DIR:-/tmp}/install.log" 2>&1 || (tail -40 "${EVIDENCE_DIR:-/tmp}/install.log"; exit 1)
ls -la apps/widgets-example/node_modules | head -30