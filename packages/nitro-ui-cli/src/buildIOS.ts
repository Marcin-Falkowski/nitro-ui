import { join, resolve } from 'node:path'
import { devServerPort } from 'nitro-ui-bundler/internal'
import { z } from 'zod'
import { readAppConfig, type AppConfig } from './appConfig'
import { prepare } from './prepare'
import { run } from './run'

const buildSettingsSchema = z.array(z.object({
  target: z.string(),
  buildSettings: z.object({
    PRODUCT_TYPE: z.string().optional(),
    PRODUCT_BUNDLE_IDENTIFIER: z.string().optional(),
    TARGET_BUILD_DIR: z.string(),
    FULL_PRODUCT_NAME: z.string(),
    EXECUTABLE_PATH: z.string().optional(),
    DEVELOPMENT_TEAM: z.string().optional(),
  }),
}))

/** A built simulator or Mac Catalyst app. */
export type IOSApp = { path: string; bundleIdentifier: string; executable: string | undefined }

/** The xcodebuild destination for the app running on this Mac with Mac Catalyst. */
const macCatalystDestination = 'platform=macOS,variant=Mac Catalyst'

/**
 * Builds the app for a simulator, or with `build: false` only locates the last build, and returns its bundle.
 */
export async function buildIOSApp(options: { root: string; release: boolean; device: string; build: boolean }): Promise<IOSApp> {
  const { root, release, device, build } = options
  if (build) await prepare(root, false)
  const config = await readAppConfig(root)
  return buildXcodeApp(root, config, xcodebuildArguments(root, config, release, `platform=iOS Simulator,id=${device}`), build)
}

/**
 * Builds the app to run on this Mac with Mac Catalyst, or with `build: false` only locates the last build, and returns its bundle.
 */
export async function buildMacApp(options: { root: string; release: boolean; build: boolean }): Promise<IOSApp> {
  const { root, release, build } = options
  if (build) await prepare(root, false)
  const config = await readAppConfig(root)
  return buildXcodeApp(root, config, await macXcodebuildArguments(root, config, release), build)
}

async function buildXcodeApp(root: string, config: AppConfig, arguments_: string[], build: boolean): Promise<IOSApp> {
  if (build) await run([...arguments_, 'build'], root)
  const app = await appBuildSettings(root, config, arguments_)
  const bundleIdentifier = app.buildSettings.PRODUCT_BUNDLE_IDENTIFIER
  if (bundleIdentifier === undefined) throw new Error('The application target has no PRODUCT_BUNDLE_IDENTIFIER.')
  const path = join(app.buildSettings.TARGET_BUILD_DIR, app.buildSettings.FULL_PRODUCT_NAME)
  // A Mac app keeps its Info.plist in Contents, and an iOS app at the top of the bundle.
  const built = await Bun.file(join(path, 'Info.plist')).exists() || await Bun.file(join(path, 'Contents', 'Info.plist')).exists()
  if (built === false) throw new Error(`No build at ${path}. Build the app first.`)
  const executablePath = app.buildSettings.EXECUTABLE_PATH
  const executable = executablePath === undefined ? undefined : join(app.buildSettings.TARGET_BUILD_DIR, executablePath)
  return { path: path, bundleIdentifier: bundleIdentifier, executable: executable }
}

// Reads the settings of the application target that the CLI launches.
async function appBuildSettings(root: string, config: AppConfig, arguments_: string[]) {
  const query = Bun.spawn([...arguments_, '-showBuildSettings', '-json', '-quiet'], { cwd: root, stdout: 'pipe', stderr: 'inherit' })
  const response = new Response(query.stdout)
  const contents: unknown = await response.json()
  const code = await query.exited
  if (code !== 0) throw new Error('Could not read the app settings from Xcode.')
  const settings = buildSettingsSchema.parse(contents)
  const apps = settings.filter((item) => {
    return item.buildSettings.PRODUCT_TYPE === 'com.apple.product-type.application' &&
      (config.ios.target === undefined || item.target === config.ios.target)
  })
  const [app] = apps
  if (apps.length !== 1 || app === undefined) throw new Error('Set ios.target in app.json to select the application target to launch.')
  return app
}

// A Mac build has to be signed even to run on this Mac, and automatic signing needs a development team for that.
// Without a team, the build is signed to run locally, which needs no Apple account. Swift packages' resource bundles
// are signed as their own targets, so only a command-line setting reaches all of them.
async function macXcodebuildArguments(root: string, config: AppConfig, release: boolean) {
  const arguments_ = xcodebuildArguments(root, config, release, macCatalystDestination)
  const app = await appBuildSettings(root, config, arguments_)
  const team = app.buildSettings.DEVELOPMENT_TEAM
  if (team === undefined || team === '') arguments_.push('CODE_SIGN_IDENTITY=-')
  return arguments_
}

function xcodebuildArguments(root: string, config: AppConfig, release: boolean, destination: string) {
  return [
    'xcodebuild', '-project', resolve(root, config.ios.project), '-scheme', config.ios.scheme,
    '-configuration', release ? 'Release' : 'Debug', '-destination', destination,
    '-derivedDataPath', join(root, '.nitro/build'),
  ]
}

export async function buildIOS(options: {
  root: string
  release: boolean
  device: string | undefined
  buildOnly: boolean
}): Promise<void> {
  const { root, release, device, buildOnly } = options
  if (buildOnly === false && device === undefined) throw new Error('Specify --device <simulator UDID>, or use --build-only.')
  if (buildOnly || device === undefined) {
    await prepare(root, false)
    const config = await readAppConfig(root)
    const destination = device === undefined ? 'generic/platform=iOS Simulator' : `platform=iOS Simulator,id=${device}`
    await run([...xcodebuildArguments(root, config, release, destination), 'build'], root)
    return
  }
  const app = await buildIOSApp({ root: root, release: release, device: device, build: true })
  await run(['xcrun', 'simctl', 'install', device, app.path], root)
  const launch = ['xcrun', 'simctl', 'launch', device, app.bundleIdentifier]
  // The dev launcher opens this server instead of showing its list. The simulator shares the Mac's localhost.
  if (release === false) launch.push('-NitroUIDevServerURL', `http://localhost:${devServerPort}`)
  await run(launch, root)
}

export async function buildMac(options: { root: string; release: boolean; buildOnly: boolean }): Promise<void> {
  const { root, release, buildOnly } = options
  if (buildOnly) {
    await prepare(root, false)
    const config = await readAppConfig(root)
    await run([...await macXcodebuildArguments(root, config, release), 'build'], root)
    return
  }
  const app = await buildMacApp({ root: root, release: release, build: true })
  // -n opens a new instance, so the app picks up the launch arguments even when an older build is still open.
  const launch = ['open', '-n', app.path]
  // The dev launcher opens this server instead of showing its list.
  if (release === false) launch.push('--args', '-NitroUIDevServerURL', `http://localhost:${devServerPort}`)
  await run(launch, root)
}
