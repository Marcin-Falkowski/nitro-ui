import { join, resolve } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { readWidgetDeclarations, widgetsSwiftSource } from '../packages/nitro-ui-cli/src/widgets.ts'

const out = process.argv[2]!
mkdirSync(out, { recursive: true })
const root = resolve(import.meta.dir, '..')
const example = await readWidgetDeclarations([
  join(root, 'apps/widgets-example/widgets/Agenda.widget.tsx'),
  join(root, 'apps/widgets-example/widgets/Week.widget.tsx'),
])
writeFileSync(join(out, 'example.swift'), widgetsSwiftSource(example))
const all = await readWidgetDeclarations([join(root, '.review/AllParams.widget.tsx')])
writeFileSync(join(out, 'allparams.swift'), widgetsSwiftSource(all))
console.log('generated kinds:', example.map((d) => d.kind).join(','), '| all-params parameter count:', all[0]?.parameters?.length)
