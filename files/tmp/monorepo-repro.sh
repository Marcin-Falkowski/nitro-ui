set -euo pipefail
rm -rf repro
mkdir -p repro/apps/App
cd repro
cat > package.json <<'JSON'
{
  "name": "repro-root",
  "private": true,
  "workspaces": ["apps/*", "../../packages/*"]
}
JSON
cat > tsconfig.json <<'JSON'
{
  "extends": "@tsconfig/node16/tsconfig.json"
}
JSON
cp -R ../packages/create-nitro-ui/template/. apps/App/
cat > apps/App/package.json <<'JSON'
{
  "name": "app",
  "private": true,
  "type": "module",
  "workspaces": ["Modules/*"],
  "scripts": {
    "bundle": "nitro-ui bundle",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "nitro-ui-core": "workspace:*",
    "nitro-ui-renderer": "workspace:*",
    "nitro-ui-navigation": "workspace:*",
    "nitro-ui-glass": "workspace:*",
    "nitro-ui-cli": "workspace:*",
    "react": "19.3.0"
  },
  "devDependencies": {
    "@types/react": "19.3.0",
    "typescript": "7.0.2"
  }
}
JSON
python - <<'PY'
from pathlib import Path
app = Path('apps/App')
(app/'app.json').write_text('{"name":"App","modules":["Modules/*","node_modules/nitro-ui-glass"]}\n')
(app/'Modules'/'Local'/'src').mkdir(parents=True, exist_ok=True)
(app/'Modules'/'Local'/'package.json').write_text('''{
  "name": "Local",
  "private": true,
  "type": "module",
  "main": "./src/index.tsx"
}\n''')
(app/'Modules'/'Local'/'src'/'index.tsx').write_text('''export function LocalComponent() { return null }\n''')
src = app/'src'/'App.tsx'
text = src.read_text()
text = "import { LocalComponent } from '../Modules/Local/src'\n" + text.replace('export function App() {', 'export function App() {\n  void LocalComponent')
src.write_text(text)
PY
