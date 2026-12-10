import { resolve } from 'node:path'
import { readWidgetDeclarations, widgetsSwiftSource } from '../packages/nitro-ui-cli/src/widgets'

const [out, ...files] = process.argv.slice(2)
if (out === undefined || files.length === 0) throw new Error('usage: gen.ts out.swift files...')
const declarations = await readWidgetDeclarations(files.map((file) => resolve(file)))
await Bun.write(out, widgetsSwiftSource(declarations))
console.log(`generated ${out} for ${declarations.map((d) => d.kind).join(', ')}`)
