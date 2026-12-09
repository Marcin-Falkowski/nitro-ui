import { findWidgetFiles, readWidgetDeclarations, widgetsSwiftSource } from '../packages/nitro-ui-cli/src/widgets'

const [out, root, dir] = process.argv.slice(2)
if (out === undefined || root === undefined || dir === undefined) throw new Error('usage: gen.ts <out> <root> <dir>')
const files = await findWidgetFiles(root, dir)
if (files.length === 0) throw new Error(`no widget files in ${root}/${dir}`)
const declarations = await readWidgetDeclarations(files)
const configurable = declarations.filter((d) => (d.parameters ?? []).length > 0).map((d) => d.kind)
console.log(`GEN ${root}: ${files.length} widgets, configurable=[${configurable.join(',')}]`)
await Bun.write(out, widgetsSwiftSource(declarations))
