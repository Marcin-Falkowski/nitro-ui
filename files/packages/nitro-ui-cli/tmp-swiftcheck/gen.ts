import { join, resolve } from 'node:path'
import { findWidgetFiles, readWidgetDeclarations, widgetsSwiftSource } from '../src/widgets'

const out = process.argv[2]!
const root = resolve(import.meta.dir, '../../..')
const example = await findWidgetFiles(join(root, 'apps/widgets-example'), 'widgets')
const scratch = await findWidgetFiles(import.meta.dir, 'fixtures')
const exampleDecls = await readWidgetDeclarations(example)
const allDecls = await readWidgetDeclarations([...example, ...scratch])
await Bun.write(join(out, 'example.swift'), widgetsSwiftSource(exampleDecls))
await Bun.write(join(out, 'all.swift'), widgetsSwiftSource(allDecls))
console.log('example kinds:', exampleDecls.map((d) => `${d.kind}(${(d.parameters ?? []).length} params)`).join(', '))
console.log('scratch files:', scratch.length, 'total kinds:', allDecls.length)
