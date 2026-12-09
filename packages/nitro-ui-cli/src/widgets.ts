import { cp, realpath, rm } from 'node:fs/promises'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { bundle } from 'nitro-ui-bundler'
import { bundleReleaseWithOptions } from 'nitro-ui-bundler/release'
import { parseAst } from 'rolldown/parseAst'
import { z } from 'zod'
import { readAppConfig, type AppConfig } from './appConfig'
import { directoryExists, isMissingFile, writeChanged } from './files'
import { discoverModules, type NativeModule } from './nativeModules'
import { packageDirectory } from './packageDirectory'

// Widgets compile their JSX against nitro-ui-widgets, have no React to compile, and run the app's own bundler plugins.
async function widgetBundleOptions(root: string) {
  const config = await readAppConfig(root)
  return {
    target: 'widget',
    platform: 'ios',
    reactCompiler: false,
    jsxImportSource: 'nitro-ui-widgets',
    appPlugins: { root: root, entries: config.bundler.plugins },
  } as const
}

const familySchema = z.enum(['small', 'medium', 'large', 'extraLarge', 'accessoryCircular', 'accessoryRectangular', 'accessoryInline'])
/** A string, or translations by locale, such as `{ en: 'Weather', de: 'Wetter' }`. */
const localizedSchema = z.union([z.string(), z.record(z.string().regex(/^[A-Za-z]{2,3}(?:[-_][A-Za-z0-9]+)*$/), z.string()).refine((value) => Object.keys(value).length > 0, 'Add at least one translation.')])
export type LocalizedString = z.infer<typeof localizedSchema>

const parameterSchema = z.object({
  name: z.string().regex(/^[a-z][A-Za-z0-9]*$/, 'Parameter names must be lowerCamelCase identifiers.'),
  title: localizedSchema,
  type: z.enum(['string', 'number', 'boolean', 'enum', 'dynamic']),
  default: z.union([z.string(), z.number(), z.boolean()]).optional(),
  options: z.array(z.object({ value: z.string().min(1), title: localizedSchema })).min(1).optional(),
}).superRefine((parameter, context) => {
  const issue = (message: string) => context.addIssue({ code: 'custom', message: `Parameter ${parameter.name}: ${message}` })
  if (parameter.type === 'enum') {
    if (parameter.options === undefined) return issue('an enum needs options.')
    const values = parameter.options.map((option) => option.value)
    if (new Set(values).size !== values.length) issue('option values must be unique.')
    if (parameter.default !== undefined && values.includes(String(parameter.default)) === false) issue('default must be one of the option values.')
    return
  }
  if (parameter.options !== undefined) issue('only enum parameters take options.')
  if (parameter.type === 'dynamic' && parameter.default !== undefined) issue('the first option the app sets is the default of a dynamic parameter.')
  if (parameter.default === undefined || parameter.type === 'dynamic') return
  if (typeof parameter.default !== parameter.type) issue(`default must be a ${parameter.type}.`)
})
export type WidgetParameter = z.infer<typeof parameterSchema>

const declarationSchema = z.object({
  kind: z.string().regex(/^[A-Za-z0-9._-]+$/).regex(/[A-Za-z0-9]/, 'Widget kind must contain a letter or digit.'),
  displayName: localizedSchema,
  description: localizedSchema,
  families: z.array(familySchema).min(1),
  background: z.string().optional(),
  /** Settings the user edits with Edit Widget, on iOS 17 and later. */
  parameters: z.array(parameterSchema).optional(),
}).superRefine((declaration, context) => {
  const names = (declaration.parameters ?? []).map((parameter) => parameter.name)
  if (new Set(names).size !== names.length) context.addIssue({ code: 'custom', message: 'Parameter names must be unique.' })
})

export type WidgetDeclaration = z.infer<typeof declarationSchema>

const controlDeclarationSchema = z.object({
  kind: z.string().regex(/^[A-Za-z0-9._-]+$/).regex(/[A-Za-z0-9]/, 'Control kind must contain a letter or digit.'),
  displayName: localizedSchema,
  description: localizedSchema.optional(),
  type: z.enum(['button', 'toggle']),
  /** The SF Symbol the control shows until its JavaScript runs, and in the controls gallery. */
  icon: z.string().min(1),
  tint: z.string().optional(),
})

export type ControlDeclaration = z.infer<typeof controlDeclarationSchema>
export type WidgetFamilyName = z.infer<typeof familySchema>

/** The app's `*.widget.tsx` files, sorted so generated code is stable. */
export async function findWidgetFiles(root: string, directory: string): Promise<string[]> {
  const glob = new Bun.Glob('**/*.widget.tsx')
  const files: string[] = []
  const widgetsDirectory = resolve(root, directory)
  try {
    for await (const path of glob.scan({ cwd: widgetsDirectory, absolute: true })) files.push(path)
  } catch (error) {
    if (isMissingFile(error)) return []
    throw error
  }
  return files.sort()
}

// Widget metadata is read from the syntax tree, so prepare never runs widget code, which may
// import Nitro modules that only load inside a runtime.
const literalSchema = z.object({ type: z.literal('Literal'), value: z.unknown() })
const arraySchema = z.object({ type: z.literal('ArrayExpression'), elements: z.array(z.unknown()) })
const wrapperSchema = z.object({ type: z.enum(['TSAsExpression', 'TSSatisfiesExpression', 'ParenthesizedExpression']), expression: z.unknown() })
const keySchema = z.union([
  z.object({ type: z.literal('Identifier'), name: z.string() }),
  z.object({ type: z.literal('Literal'), value: z.string() }),
])
const propertySchema = z.object({ type: z.literal('Property'), computed: z.literal(false), key: keySchema, value: z.unknown() })
const defaultExportSchema = z.object({
  type: z.literal('ExportDefaultDeclaration'),
  declaration: z.object({
    type: z.literal('CallExpression'),
    callee: z.object({ type: z.literal('Identifier'), name: z.string() }),
    arguments: z.tuple([z.object({ type: z.literal('ObjectExpression'), properties: z.array(z.unknown()) })]),
  }),
})
const programSchema = z.object({ body: z.array(z.unknown()) })
const metadataKeys = new Set(['kind', 'displayName', 'description', 'families', 'background', 'parameters'])
const controlMetadataKeys = new Set(['kind', 'displayName', 'description', 'type', 'icon', 'tint'])
const objectSchema = z.object({ type: z.literal('ObjectExpression'), properties: z.array(z.unknown()) })

function unwrap(node: unknown): unknown {
  const wrapper = wrapperSchema.safeParse(node)
  return wrapper.success ? unwrap(wrapper.data.expression) : node
}

function literalValue(node: unknown): unknown {
  const value = unwrap(node)
  const literal = literalSchema.safeParse(value)
  if (literal.success) return literal.data.value
  const array = arraySchema.safeParse(value)
  if (array.success) {
    const items: unknown[] = []
    for (const element of array.data.elements) {
      const item = literalValue(element)
      if (item === undefined) return undefined
      items.push(item)
    }
    return items
  }
  const object = objectSchema.safeParse(value)
  if (object.success) {
    const result: Record<string, unknown> = {}
    for (const node of object.data.properties) {
      const property = propertySchema.safeParse(node)
      if (property.success === false) return undefined
      const key = property.data.key.type === 'Identifier' ? property.data.key.name : property.data.key.value
      const item = literalValue(property.data.value)
      if (item === undefined) return undefined
      result[key] = item
    }
    return result
  }
  return undefined
}

/** Reads the literal metadata of the file's `export default <callee>({ ... })`. */
async function readMetadata(file: string, callee: string, keys: Set<string>): Promise<Record<string, unknown>> {
  const source = await Bun.file(file).text()
  const program = programSchema.parse(parseAst(source, { lang: file.endsWith('.tsx') ? 'tsx' : 'ts' }, file))
  const call = program.body.map((statement) => defaultExportSchema.safeParse(statement)).find((result) => result.success && result.data.declaration.callee.name === callee)
  if (call === undefined || call.data === undefined) {
    throw new Error(`${file} must use \`export default ${callee}({ ... })\`.`)
  }
  const [options] = call.data.declaration.arguments
  const metadata: Record<string, unknown> = {}
  for (const node of options.properties) {
    const property = propertySchema.safeParse(node)
    if (property.success === false) continue
    const key = property.data.key.type === 'Identifier' ? property.data.key.name : property.data.key.value
    if (keys.has(key) === false) continue
    const value = literalValue(property.data.value)
    if (value === undefined) throw new Error(`${file}: write \`${key}\` as a literal, so nitro-ui prepare can read it without running the file.`)
    metadata[key] = value
  }
  return metadata
}

async function readDeclaration(file: string): Promise<WidgetDeclaration> {
  const metadata = await readMetadata(file, 'defineWidget', metadataKeys)
  const parsed = declarationSchema.safeParse(metadata)
  if (parsed.success === false) throw new Error(`${file}: ${parsed.error.message}`)
  return parsed.data
}

/** Reads each widget's `defineWidget` metadata, which WidgetKit needs at build time. */
export async function readWidgetDeclarations(files: string[]): Promise<WidgetDeclaration[]> {
  const declarations: WidgetDeclaration[] = []
  const kinds = new Set<string>()
  const typeNames = new Set<string>()
  for (const file of files) {
    const declaration = await readDeclaration(file)
    if (kinds.has(declaration.kind)) throw new Error(`Two widgets use the kind "${declaration.kind}". Each kind must be unique.`)
    kinds.add(declaration.kind)
    const typeName = swiftTypeName(declaration.kind)
    if (typeNames.has(typeName)) {
      throw new Error(`Widget kind "${declaration.kind}" conflicts with another widget's generated Swift type "${typeName}".`)
    }
    typeNames.add(typeName)
    declarations.push(declaration)
  }
  return declarations
}

/** The app's `*.activity.tsx` files, which declare Live Activities, sorted so generated code is stable. */
export async function findActivityFiles(root: string, directory: string): Promise<string[]> {
  const glob = new Bun.Glob('**/*.activity.tsx')
  const files: string[] = []
  try {
    for await (const path of glob.scan({ cwd: resolve(root, directory), absolute: true })) files.push(path)
  } catch (error) {
    if (isMissingFile(error)) return []
    throw error
  }
  return files.sort()
}

/** The app's `*.control.ts` files, which declare Control Center controls, sorted so generated code is stable. */
export async function findControlFiles(root: string, directory: string): Promise<string[]> {
  const glob = new Bun.Glob('**/*.control.{ts,tsx}')
  const files: string[] = []
  try {
    for await (const path of glob.scan({ cwd: resolve(root, directory), absolute: true })) files.push(path)
  } catch (error) {
    if (isMissingFile(error)) return []
    throw error
  }
  return files.sort()
}

/** Reads each control's `defineControl` metadata, which iOS needs at build time. */
export async function readControlDeclarations(files: string[], widgets: WidgetDeclaration[]): Promise<ControlDeclaration[]> {
  const declarations: ControlDeclaration[] = []
  const kinds = new Set(widgets.map((widget) => widget.kind))
  const typeNames = new Set(widgets.map((widget) => swiftTypeName(widget.kind)))
  for (const file of files) {
    const parsed = controlDeclarationSchema.safeParse(await readMetadata(file, 'defineControl', controlMetadataKeys))
    if (parsed.success === false) throw new Error(`${file}: ${parsed.error.message}`)
    const declaration = parsed.data
    if (kinds.has(declaration.kind)) throw new Error(`Two widgets or controls use the kind "${declaration.kind}". Each kind must be unique.`)
    kinds.add(declaration.kind)
    const typeName = swiftControlTypeName(declaration.kind)
    if (typeNames.has(typeName)) throw new Error(`Control kind "${declaration.kind}" conflicts with another generated Swift type "${typeName}".`)
    typeNames.add(typeName)
    declarations.push(declaration)
  }
  return declarations
}

/** Writes the widget bundle's entry, which registers every widget, Live Activity and control with the native host. */
async function writeWidgetsEntry(root: string, files: string[], activityFiles: string[], controlFiles: string[]): Promise<string> {
  const config = await readAppConfig(root)
  const options: string[] = []
  if (config.scheme !== undefined) options.push(`scheme: ${JSON.stringify(config.scheme)}`)
  if (activityFiles.length > 0) options.push(`activities: [${activityFiles.map((_, index) => `activity${index}`).join(', ')}]`)
  if (controlFiles.length > 0) options.push(`controls: [${controlFiles.map((_, index) => `control${index}`).join(', ')}]`)
  const imports = [
    ...files.map((file, index) => `import widget${index} from ${JSON.stringify(file)}`),
    ...activityFiles.map((file, index) => `import activity${index} from ${JSON.stringify(file)}`),
    ...controlFiles.map((file, index) => `import control${index} from ${JSON.stringify(file)}`),
  ]
  const list = files.map((_, index) => `widget${index}`).join(', ')
  const source = `// Generated by nitro-ui. Do not edit.
import { registerWidgets } from 'nitro-ui-widgets/register'
${imports.join('\n')}

registerWidgets([${list}]${options.length === 0 ? '' : `, { ${options.join(', ')} }`})
`
  const entry = join(root, '.nitro/widgets/index.ts')
  await writeChanged(entry, source)
  return entry
}

/** What `nitro-ui start` passes the dev server so it can hot reload widgets. Empty when the app has none. */
export async function widgetsDevServerArguments(root: string): Promise<string[]> {
  const config = await readAppConfig(root)
  const files = await findWidgetFiles(root, config.widgets)
  const activityFiles = await findActivityFiles(root, config.widgets)
  const controlFiles = await findControlFiles(root, config.widgets)
  if (files.length === 0 && activityFiles.length === 0 && controlFiles.length === 0) return []
  const entry = await writeWidgetsEntry(root, files, activityFiles, controlFiles)
  return [
    '--widgets-entry', entry,
    '--widgets-directory', resolve(root, config.widgets),
    '--widgets-options', JSON.stringify(await widgetBundleOptions(root)),
  ]
}

/**
 * Packages declare whether their native code can run in an app extension with `nitroUIAppExtension` in
 * package.json: `false` when it uses APIs extensions can't, such as `UIApplication.shared`, or the
 * Swift product and C++ namespace the extension registers when it can.
 */
const appExtensionSchema = z.object({
  nitroUIAppExtension: z.union([z.literal(false), z.object({ product: z.string().min(1), namespace: z.string().min(1) })]).optional(),
})

async function appExtensionSupport(directory: string) {
  const manifest: unknown = await Bun.file(join(directory, 'package.json')).json()
  return appExtensionSchema.parse(manifest).nitroUIAppExtension
}

/** A framework package the widget extension links only when the widget bundle reaches it. */
export interface OptionalWidgetFrameworkModule {
  packageName: string
  name: string
  namespace: string
}

/** The framework's native packages, from the CLI's own dependencies. */
async function frameworkPackageNames(frameworkDirectory: string): Promise<string[]> {
  const manifest: unknown = await Bun.file(join(frameworkDirectory, 'package.json')).json()
  const parsed = z.object({ dependencies: z.record(z.string(), z.string()).default({}) }).parse(manifest)
  return Object.keys(parsed.dependencies).sort()
}

/** The native code the widget extension links: the app modules and framework packages the widget bundle imports. */
export interface WidgetNativeDependencies {
  modules: NativeModule[]
  frameworkModules: OptionalWidgetFrameworkModule[]
}

async function canonicalPath(path: string): Promise<string | undefined> {
  try {
    return await realpath(path)
  } catch (error) {
    if (isMissingFile(error)) return undefined
    throw error
  }
}

/**
 * Bundles the widgets without writing the result, and reads which Nitro module packages the
 * module graph reaches. Modules the widgets never import stay out of the extension, so the
 * linker can drop their code instead of keeping it alive through registration.
 */
export async function findWidgetNativeDependencies(options: {
  root: string
  frameworkDirectory: string
  files: string[]
  activityFiles: string[]
  controlFiles: string[]
  modules: NativeModule[]
}): Promise<WidgetNativeDependencies> {
  const entry = await writeWidgetsEntry(options.root, options.files, options.activityFiles, options.controlFiles)
  const output = await bundle(entry, undefined, await widgetBundleOptions(options.root))
  const moduleIds = output.output.flatMap((item) => (item.type === 'chunk' ? item.moduleIds : []))
  const paths: string[] = []
  for (const id of moduleIds) {
    if (id.startsWith('\0')) continue
    const path = await canonicalPath(id)
    if (path !== undefined) paths.push(path)
  }
  function reaches(directory: string): boolean {
    const prefix = directory.endsWith(sep) ? directory : `${directory}${sep}`
    return paths.some((path) => path.startsWith(prefix))
  }
  const frameworkModules: OptionalWidgetFrameworkModule[] = []
  const unavailable: string[] = []
  for (const packageName of await frameworkPackageNames(options.frameworkDirectory)) {
    const directory = await canonicalPath(packageDirectory(packageName, options.frameworkDirectory))
    if (directory === undefined || reaches(directory) === false) continue
    const support = await appExtensionSupport(directory)
    if (support === false) unavailable.push(packageName)
    else if (support !== undefined) frameworkModules.push({ packageName: packageName, name: support.product, namespace: support.namespace })
  }
  const modules = options.modules.filter((module) => reaches(module.directory))
  for (const module of modules) {
    if (await appExtensionSupport(module.directory) === false) unavailable.push(module.wrapper)
  }
  if (unavailable.length > 0) {
    throw new Error(`Widgets import ${unavailable.join(', ')}, which can't run in an app extension. Move that code out of the widget files and the modules they import.`)
  }
  return {
    modules: modules,
    frameworkModules: frameworkModules,
  }
}

const linkedModulesPath = '.nitro/widgets/linked-modules.json'
const linkedModulesSchema = z.array(z.string())

/** The native packages the extension links, by package name, so a later bundle can check them. */
export function linkedModuleNames(dependencies: WidgetNativeDependencies): string[] {
  const names = [...dependencies.frameworkModules.map((module) => module.packageName), ...dependencies.modules.map((module) => module.wrapper)]
  return names.sort()
}

export async function writeLinkedWidgetModules(root: string, dependencies: WidgetNativeDependencies): Promise<void> {
  await writeChanged(join(root, linkedModulesPath), `${JSON.stringify(linkedModuleNames(dependencies), undefined, 2)}\n`)
}

// prepare decides what the extension links, but widget imports can change before the next build.
async function checkLinkedWidgetModules(root: string, files: string[], activityFiles: string[], controlFiles: string[]): Promise<void> {
  let linked: string[]
  try {
    const contents: unknown = await Bun.file(join(root, linkedModulesPath)).json()
    linked = linkedModulesSchema.parse(contents)
  } catch (error) {
    if (isMissingFile(error)) throw new Error('Run nitro-ui prepare before bundling widgets.')
    throw error
  }
  const frameworkDirectory = resolve(import.meta.dir, '..')
  const modules: NativeModule[] = []
  for (const module of await discoverModules(root, (await readAppConfig(root)).modules)) {
    const header = join(module.directory, 'nitrogen/generated/apple/c++/include', module.name, `${module.name}Autolinking.hpp`)
    if (await Bun.file(header).exists()) modules.push(module)
  }
  const dependencies = await findWidgetNativeDependencies({ root: root, frameworkDirectory: frameworkDirectory, files: files, activityFiles: activityFiles, controlFiles: controlFiles, modules: modules })
  const missing = linkedModuleNames(dependencies).filter((name) => linked.includes(name) === false)
  if (missing.length > 0) {
    throw new Error(`Widgets now import ${missing.join(', ')}, which the widget extension doesn't link yet. Run nitro-ui prepare, then build again.`)
  }
}

/** Bundles the widgets for the extension: plain JavaScript in Debug, Hermes bytecode in Release. */
export async function bundleWidgets(options: { root: string; xcode: boolean; release: boolean; output: string | undefined }): Promise<void> {
  const { root } = options
  const config = await readAppConfig(root)
  const files = await findWidgetFiles(root, config.widgets)
  const activityFiles = await findActivityFiles(root, config.widgets)
  const controlFiles = await findControlFiles(root, config.widgets)
  if (files.length === 0 && activityFiles.length === 0 && controlFiles.length === 0) {
    throw new Error(`No *.widget.tsx, *.activity.tsx or *.control.ts files in ${join(root, config.widgets)}.`)
  }
  await checkLinkedWidgetModules(root, files, activityFiles, controlFiles)
  const entry = await writeWidgetsEntry(root, files, activityFiles, controlFiles)
  let release: boolean
  let destination: string
  if (options.xcode) {
    const directory = process.env.TARGET_BUILD_DIR
    const resources = process.env.UNLOCALIZED_RESOURCES_FOLDER_PATH
    if (directory === undefined || resources === undefined) throw new Error('The --xcode option requires an Xcode build environment.')
    release = process.env.CONFIGURATION !== 'Debug'
    destination = join(directory, resources, release ? 'widgets.hbc' : 'widgets.js')
  } else {
    if (options.output === undefined) throw new Error('Specify --output or --xcode.')
    release = options.release
    destination = resolve(root, options.output)
  }
  if (release) {
    await bundleReleaseWithOptions(entry, destination, await widgetBundleOptions(root))
  } else {
    await bundle(entry, destination, await widgetBundleOptions(root))
  }
  if (options.xcode) await copyWidgetResources(root, dirname(destination))
}

/** Copies `widgets/assets` and the fonts app.json lists into the extension, where `Image` and `fontFamily` find them. */
async function copyWidgetResources(root: string, resources: string): Promise<void> {
  const config = await readAppConfig(root)
  const assets = join(root, config.widgets, 'assets')
  const destination = join(resources, 'NitroWidgetAssets')
  await rm(destination, { recursive: true, force: true })
  if (await directoryExists(assets)) await cp(assets, destination, { recursive: true })
  for (const font of config.fonts) await cp(resolve(root, font), join(resources, basename(font)))
}

const swiftFamilies: Record<WidgetFamilyName, string> = {
  small: '.systemSmall',
  medium: '.systemMedium',
  large: '.systemLarge',
  extraLarge: '.systemExtraLarge',
  accessoryCircular: '.accessoryCircular',
  accessoryRectangular: '.accessoryRectangular',
  accessoryInline: '.accessoryInline',
}

function swiftTypeName(kind: string): string {
  const words = kind.split(/[^A-Za-z0-9]+/).filter((word) => word.length > 0)
  const name = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('')
  return /^[A-Za-z]/.test(name) ? `${name}Widget` : `Widget${name}`
}

function swiftControlTypeName(kind: string): string {
  return swiftTypeName(kind).replace(/Widget$/, 'Control').replace(/^Widget/, 'Control')
}

function swiftString(value: string): string {
  return JSON.stringify(value)
}

/** The text Swift compiles in where it needs a literal, such as App Intent titles: English, or the first translation. */
function baseText(value: LocalizedString): string {
  if (typeof value === 'string') return value
  const english = Object.entries(value).find(([locale]) => locale === 'en' || locale.startsWith('en-') || locale.startsWith('en_'))
  const first = Object.values(value)[0]
  return english?.[1] ?? first ?? ''
}

/** A Swift expression that picks the translation for the user's preferred languages at runtime. */
function localizedExpression(value: LocalizedString): string {
  if (typeof value === 'string') return swiftString(value)
  const pairs = Object.entries(value).map(([locale, text]) => `${swiftString(locale)}: ${swiftString(text)}`)
  return `nitroLocalized([${pairs.join(', ')}], fallback: ${swiftString(baseText(value))})`
}

function upperFirst(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

interface GeneratedIntent {
  name: string
  source: string
}

function parameterSwift(typeName: string, kind: string, parameter: WidgetParameter): { property: string; value: string; types: string } {
  const title = swiftString(baseText(parameter.title))
  const name = parameter.name
  if (parameter.type === 'enum') {
    const enumName = `${typeName}${upperFirst(name)}Option`
    const options = parameter.options ?? []
    const cases = options.map((option, index) => `  case option${index} = ${swiftString(option.value)}`)
    const representations = options.map((option, index) => `    .option${index}: ${swiftString(baseText(option.title))}`)
    const defaultIndex = parameter.default === undefined ? 0 : options.findIndex((option) => option.value === String(parameter.default))
    const types = `@available(iOS 17.0, *)
public enum ${enumName}: String, AppEnum {
${cases.join('\n')}

  public static let typeDisplayRepresentation: TypeDisplayRepresentation = ${title}
  public static let caseDisplayRepresentations: [Self: DisplayRepresentation] = [
${representations.join(',\n')}
  ]
}`
    return {
      property: `  @Parameter(title: ${title}, default: .option${Math.max(defaultIndex, 0)})\n  public var ${name}: ${enumName}`,
      value: `${name}.rawValue`,
      types: types,
    }
  }
  if (parameter.type === 'dynamic') {
    const entityName = `${typeName}${upperFirst(name)}Entity`
    const types = `@available(iOS 17.0, *)
public struct ${entityName}: AppEntity {
  public static let typeDisplayRepresentation: TypeDisplayRepresentation = ${title}
  public static let defaultQuery = ${entityName}Query()

  public let id: String
  public let title: String

  public init(id: String, title: String) {
    self.id = id
    self.title = title
  }

  public var displayRepresentation: DisplayRepresentation {
    DisplayRepresentation(title: "\\(title)")
  }
}

/// Lists the choices the app set with \`Widgets.setParameterOptions\`.
@available(iOS 17.0, *)
public struct ${entityName}Query: EntityQuery {
  public init() {}

  public func entities(for identifiers: [String]) async throws -> [${entityName}] {
    return try await suggestedEntities().filter { identifiers.contains($0.id) }
  }

  public func suggestedEntities() async throws -> [${entityName}] {
    return NitroWidgetParameterOptions.options(kind: ${swiftString(kind)}, parameter: ${swiftString(name)}).map { ${entityName}(id: $0.value, title: $0.title) }
  }

  public func defaultResult() async -> ${entityName}? {
    return try? await suggestedEntities().first
  }
}`
    return { property: `  @Parameter(title: ${title})\n  public var ${name}: ${entityName}?`, value: `${name}?.id`, types: types }
  }
  const swiftTypes = { string: 'String', number: 'Double', boolean: 'Bool' } as const
  const swiftType = swiftTypes[parameter.type]
  if (parameter.default === undefined) {
    return { property: `  @Parameter(title: ${title})\n  public var ${name}: ${swiftType}?`, value: `${name}.map { String(describing: $0) }`, types: '' }
  }
  const defaultValue = typeof parameter.default === 'string' ? swiftString(parameter.default) : String(parameter.default)
  return { property: `  @Parameter(title: ${title}, default: ${defaultValue})\n  public var ${name}: ${swiftType}`, value: `String(describing: ${name})`, types: '' }
}

function intentSwift(declaration: WidgetDeclaration, typeName: string): GeneratedIntent | undefined {
  const parameters = declaration.parameters ?? []
  if (parameters.length === 0) return undefined
  const name = `${typeName}Intent`
  const generated = parameters.map((parameter) => parameterSwift(typeName, declaration.kind, parameter))
  const values = parameters.map((parameter, index) => `      ${swiftString(parameter.name)}: ${generated[index]?.value ?? 'nil'},`)
  const source = `@available(iOS 17.0, *)
public struct ${name}: NitroWidgetIntent {
  public static let title: LocalizedStringResource = ${swiftString(baseText(declaration.displayName))}
  public static let description = IntentDescription(${swiftString(baseText(declaration.description))})

  public init() {}

${generated.map((item) => item.property).join('\n\n')}

  public var nitroConfiguration: [String: String] {
    let values: [String: String?] = [
${values.join('\n')}
    ]
    return values.compactMapValues { $0 }
  }
}
${generated.map((item) => item.types).filter((types) => types !== '').join('\n\n')}`
  return { name: name, source: source }
}

/** Writes the widget extension's entry point into its target folder. */
export async function writeWidgetBundle(root: string, config: AppConfig, declarations: WidgetDeclaration[], hasActivities: boolean, controls: ControlDeclaration[] = []): Promise<void> {
  const directory = join(dirname(resolve(root, config.ios.project)), config.ios.widgetExtension)
  if (await directoryExists(directory) === false) {
    console.warn(`The app has widgets, but ${directory} doesn't exist. Run nitro-ui add-widgets, or set ios.widgetExtension in app.json to the widget extension's folder.`)
    return
  }
  await writeChanged(join(directory, 'NitroUIWidgetBundle.swift'), widgetsSwiftSource(declarations, hasActivities, controls))
}

/**
 * The widget extension's entry point, which declares each widget to WidgetKit. It's written into the
 * extension target's folder rather than the NitroUIAppWidgets package, because Xcode extracts App Intent
 * metadata, which Edit Widget needs, only from the extension's own sources.
 */
export function widgetsSwiftSource(declarations: WidgetDeclaration[], hasActivities = false, controls: ControlDeclaration[] = []): string {
  const intents: string[] = []
  const structs: string[] = []
  const modern: string[] = []
  const legacy: string[] = []
  for (const declaration of declarations) {
    const typeName = swiftTypeName(declaration.kind)
    const families = declaration.families.map((family) => swiftFamilies[family]).join(', ')
    const background = declaration.background === undefined ? '' : `,\n      background: ${swiftString(declaration.background)}`
    const widgetStruct = (name: string, header: string, intentArgument: string) => `${header}struct ${name}: Widget {
  var body: some WidgetConfiguration {
    NitroWidgetConfiguration.make(
      kind: ${swiftString(declaration.kind)},
      displayName: ${localizedExpression(declaration.displayName)},
      description: ${localizedExpression(declaration.description)},
      families: [${families}]${background}${intentArgument},
      registerModules: NitroUIAppWidgets.registerModules
    )
  }
}`
    const intent = intentSwift(declaration, typeName)
    if (intent === undefined) {
      structs.push(widgetStruct(typeName, '', ''))
      modern.push(typeName)
      legacy.push(typeName)
      continue
    }
    intents.push(intent.source)
    structs.push(widgetStruct(typeName, '@available(iOS 17.0, *)\n', `,\n      intent: ${intent.name}.self`))
    // Before iOS 17 the widget can't be edited, so it renders with its parameters' defaults.
    structs.push(widgetStruct(`${typeName}Static`, '', ''))
    modern.push(typeName)
    legacy.push(`${typeName}Static`)
  }
  // Live Activities need iOS 16.2. The bundle that only runs on iOS 17 includes them directly.
  const activity = 'NitroLiveActivityWidget(registerModules: NitroUIAppWidgets.registerModules)'
  // Controls need iOS 18, so every bundle guards them.
  const controlLines = controls.length === 0
    ? []
    : [`    if #available(iOS 18.0, *) {\n${controls.map((control) => `      ${swiftControlTypeName(control.kind)}()`).join('\n')}\n    }`]
  const withActivities = (widgets: string[], guarded: boolean) => {
    const lines = widgets.map((widget) => `    ${widget}()`)
    if (hasActivities) lines.push(guarded ? `    if #available(iOS 16.2, *) {\n      ${activity}\n    }` : `    ${activity}`)
    return [...lines, ...controlLines]
  }
  const bundle = (name: string, widgets: string[], header: string, guarded = true) => `${header}struct ${name}: WidgetBundle {
  init() {
    // WidgetKit creates the bundle on the main thread.
    MainActor.assumeIsolated { nitroInstallActions() }
  }

  var body: some Widget {
${withActivities(widgets, guarded).join('\n')}
  }
}`
  // Edit Widget needs App Intent configurations, which arrived in iOS 17. A widget bundle can't pick
  // between two configurations of the same kind, so the entry point picks between two bundles.
  const entry = intents.length === 0
    ? bundle('NitroUIWidgetBundle', modern, '@main\n')
    : `@main
enum NitroUIWidgetBundle {
  static func main() {
    if #available(iOS 17.0, *) {
      NitroUIConfigurableWidgetBundle.main()
    } else {
      NitroUIStaticWidgetBundle.main()
    }
  }
}

${bundle('NitroUIConfigurableWidgetBundle', modern, '@available(iOS 17.0, *)\n', false)}

${bundle('NitroUIStaticWidgetBundle', legacy, '')}`
  const controlStructs = controls.map((control) => {
    const type = control.type === 'toggle' ? 'toggle' : 'button'
    const intent = control.type === 'toggle' ? 'NitroControlToggleIntent' : 'NitroControlButtonIntent'
    const tint = control.tint === undefined ? '' : `, tint: ${swiftString(control.tint)}`
    return `@available(iOS 18.0, *)
struct ${swiftControlTypeName(control.kind)}: ControlWidget {
  var body: some ControlWidgetConfiguration {
    NitroControlConfiguration.${type}(
      kind: ${swiftString(control.kind)},
      displayName: ${localizedExpression(control.displayName)},
      description: ${control.description === undefined ? 'nil' : localizedExpression(control.description)},
      fallback: NitroControlValue(title: ${localizedExpression(control.displayName)}, icon: ${swiftString(control.icon)}${tint}),
      action: ${intent}(kind: ${swiftString(control.kind)}),
      registerModules: NitroUIAppWidgets.registerModules
    )
  }
}`
  })
  const controlIntents = controls.length === 0 ? '' : `
/// Runs a Control Center button's \`perform\` in the extension.
@available(iOS 18.0, *)
struct NitroControlButtonIntent: AppIntent {
  static let title: LocalizedStringResource = "Control button"
  static let isDiscoverable = false

  @Parameter(title: "Control")
  var kind: String

  init() {}

  init(kind: String) {
    self.kind = kind
  }

  func perform() async throws -> some IntentResult {
    try await NitroControls.perform(kind: kind, value: nil)
    return .result()
  }
}

/// Runs a Control Center toggle's \`perform\` in the extension, with its new value.
@available(iOS 18.0, *)
struct NitroControlToggleIntent: SetValueIntent {
  static let title: LocalizedStringResource = "Control toggle"
  static let isDiscoverable = false

  @Parameter(title: "Control")
  var kind: String

  @Parameter(title: "On")
  var value: Bool

  init() {}

  init(kind: String) {
    self.kind = kind
  }

  func perform() async throws -> some IntentResult {
    try await NitroControls.perform(kind: kind, value: value)
    return .result()
  }
}

${controlStructs.join('\n\n')}
`
  return `// Generated by nitro-ui prepare from the app's *.widget.tsx and *.control.ts files. Do not edit.
import AppIntents
import NitroUIAppWidgets
import SwiftUI
import WidgetKit

${entry}

/// Lets widget \`Button\`s and \`Toggle\`s run their actions, on iOS 17 and later.
@MainActor
private func nitroInstallActions() {
  guard #available(iOS 17.0, *) else { return }
  NitroWidgetActions.install(
    registerModules: NitroUIAppWidgets.registerModules,
    button: { kind, action, label in
      AnyView(Button(intent: NitroWidgetButtonIntent(kind: kind, action: action)) { label }.buttonStyle(.plain))
    },
    toggle: { kind, action, isOn, label in
      AnyView(Toggle(isOn: isOn, intent: NitroWidgetToggleIntent(kind: kind, action: action)) { label })
    }
  )
}

/// Performs a widget \`Button\`'s action in the extension.
@available(iOS 17.0, *)
struct NitroWidgetButtonIntent: AppIntent {
  static let title: LocalizedStringResource = "Widget button"
  static let isDiscoverable = false

  @Parameter(title: "Widget")
  var kind: String

  @Parameter(title: "Action")
  var action: String

  init() {}

  init(kind: String, action: String) {
    self.kind = kind
    self.action = action
  }

  func perform() async throws -> some IntentResult {
    try await NitroWidgetActions.perform(kind: kind, action: action, value: nil)
    return .result()
  }
}

/// Performs a widget \`Toggle\`'s action in the extension, with its new value.
@available(iOS 17.0, *)
struct NitroWidgetToggleIntent: SetValueIntent {
  static let title: LocalizedStringResource = "Widget toggle"
  static let isDiscoverable = false

  @Parameter(title: "Widget")
  var kind: String

  @Parameter(title: "Action")
  var action: String

  @Parameter(title: "On")
  var value: Bool

  init() {}

  init(kind: String, action: String) {
    self.kind = kind
    self.action = action
  }

  func perform() async throws -> some IntentResult {
    try await NitroWidgetActions.perform(kind: kind, action: action, value: value)
    return .result()
  }
}

/// Picks the translation for the user's preferred languages, by language and then by language code.
private func nitroLocalized(_ translations: [String: String], fallback: String) -> String {
  for preferred in Locale.preferredLanguages {
    let normalized = preferred.replacingOccurrences(of: "_", with: "-")
    if let text = translations.first(where: { $0.key.replacingOccurrences(of: "_", with: "-").caseInsensitiveCompare(normalized) == .orderedSame })?.value {
      return text
    }
    let language = normalized.split(separator: "-").first.map(String.init) ?? normalized
    if let text = translations.first(where: { $0.key.split(whereSeparator: { $0 == "-" || $0 == "_" }).first.map(String.init) == language })?.value {
      return text
    }
  }
  return fallback
}

${structs.join('\n\n')}
${intents.length === 0 ? '' : `\n${intents.join('\n\n')}\n`}${controlIntents}`
}
