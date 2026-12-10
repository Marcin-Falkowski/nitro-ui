import { resolve } from 'node:path'
import { readWidgetDeclarations, widgetsSwiftSource } from '../packages/nitro-ui-cli/src/widgets'

const files = process.argv.slice(2).map((file) => resolve(file))
const declarations = await readWidgetDeclarations(files)
console.error(`declarations: ${declarations.map((d) => `${d.kind}(${(d.parameters ?? []).length} params)`).join(', ')}`)
process.stdout.write(widgetsSwiftSource(declarations))
