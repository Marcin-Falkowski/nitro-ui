import { resolve } from 'node:path'
import { readWidgetDeclarations, widgetsSwiftSource } from '../packages/nitro-ui-cli/src/widgets'

const out = process.argv[2]!
const sets: Record<string, string[]> = {
  example: ['apps/widgets-example/widgets/Agenda.widget.tsx', 'apps/widgets-example/widgets/Week.widget.tsx'],
  agenda: ['apps/widgets-example/widgets/Agenda.widget.tsx'],
  scratch: ['.ftest/widgets/Scratch.widget.tsx'],
  edge: ['.ftest/widgets/Edge.widget.tsx'],
}
for (const [name, files] of Object.entries(sets)) {
  try {
    const declarations = await readWidgetDeclarations(files.map((file) => resolve(file)))
    await Bun.write(`${out}/${name}.swift`, widgetsSwiftSource(declarations))
    console.log(`GEN ${name} ok (${declarations.map((d) => `${d.kind}:${(d.parameters ?? []).length} params`).join(', ')})`)
  } catch (error) {
    console.log(`GEN ${name} failed: ${error instanceof Error ? error.message : String(error)}`)
  }
}
