import { spawn } from 'bun'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { devServerPort } from '../config'
import type { IOSProject } from '../ios/build'
import { run } from '../run'

/** The xcodebuild destination for the app running on this Mac with Mac Catalyst. */
const destination = 'platform=macOS,variant=Mac Catalyst'

type TargetSettings = { buildSettings: { PRODUCT_TYPE?: unknown; DEVELOPMENT_TEAM?: unknown } }

function isTargetSettings(value: unknown): value is TargetSettings {
  return value != null && typeof value === 'object' &&
    'buildSettings' in value && value.buildSettings != null && typeof value.buildSettings === 'object'
}

function derivedDataPath(entry: string) {
  return join(dirname(dirname(resolve(entry))), '.nitro', 'mac')
}

function appPath(entry: string, scheme: string) {
  return join(derivedDataPath(entry), 'Build', 'Products', 'Debug-maccatalyst', `${scheme}.app`)
}

// A Mac build has to be signed even to run on this Mac, and automatic signing needs a development team for that.
// Without one, the build is signed to run locally, which needs no Apple account. Swift packages' resource bundles
// are signed as their own targets, so only command-line settings reach all of them.
const localSigning = ['DEVELOPMENT_TEAM=', 'CODE_SIGN_IDENTITY=-']

/** Whether xcodebuild failed because this Mac can't sign with the app's team, as when its certificate isn't installed. */
function isMissingSigningIdentity(output: string) {
  return output.includes('No signing certificate') || output.includes('requires a development team') || output.includes('No Account for Team')
}

async function signingArguments(arguments_: string[], signal: AbortSignal) {
  const response: unknown = JSON.parse(await run([...arguments_, '-showBuildSettings', '-json', '-quiet'], { signal }))
  if (!Array.isArray(response)) throw new Error('Could not read the app settings from Xcode.')
  const apps = response.filter(isTargetSettings).filter((target) => target.buildSettings.PRODUCT_TYPE === 'com.apple.product-type.application')
  const hasTeam = apps.some((target) => typeof target.buildSettings.DEVELOPMENT_TEAM === 'string' && target.buildSettings.DEVELOPMENT_TEAM !== '')
  return hasTeam ? [] : localSigning
}

/** Builds the Debug app to run on this Mac with Mac Catalyst, and returns its bundle. */
export async function buildMac(entry: string, ios: IOSProject, signal: AbortSignal): Promise<string> {
  const arguments_ = [
    'xcrun', 'xcodebuild', '-project', ios.project, '-scheme', ios.scheme,
    '-configuration', 'Debug', '-destination', destination, '-derivedDataPath', derivedDataPath(entry),
  ]
  console.log('Building for this Mac…')
  const signing = await signingArguments(arguments_, signal)
  try {
    await run([...arguments_, '-quiet', ...signing, 'build'], { signal })
  } catch (error) {
    if (signing.length > 0 || !(error instanceof Error) || !isMissingSigningIdentity(error.message)) throw error
    // A Debug build only runs on this Mac, so it doesn't need the team's certificate.
    console.log('This Mac has no certificate for the app\'s development team. Signing the build to run locally instead.')
    await run([...arguments_, '-quiet', ...localSigning, 'build'], { signal })
  }
  return appPath(entry, ios.scheme)
}

/** Returns the last Debug build for this Mac without building. */
export function lastMacBuild(entry: string, ios: IOSProject): string {
  const app = appPath(entry, ios.scheme)
  if (existsSync(app) === false) throw new Error('No Mac build yet. Press d to build and open the app first.')
  return app
}

let stopLogs: (() => void) | undefined

/** Opens a built app on this Mac, replacing a running copy, and streams its output to the terminal. */
export async function openMac(app: string, signal: AbortSignal) {
  const executableName = (await run(['plutil', '-extract', 'CFBundleExecutable', 'raw', '-o', '-', join(app, 'Contents', 'Info.plist')], { signal })).trim()
  const executable = join(app, 'Contents', 'MacOS', executableName)
  // Each open starts a fresh process, as a simulator launch does. pkill fails when no copy is running.
  await run(['pkill', '-f', executable], { signal }).catch(() => undefined)

  stopLogs?.()
  // macOS doesn't let the app open a file in a protected folder such as Desktop, where the project may be.
  const consoleFile = join(tmpdir(), `nitro-ui-mac-${process.pid}.log`)
  await writeFile(consoleFile, '')
  const logs = new AbortController()
  stopLogs = () => logs.abort()
  const logSignal = AbortSignal.any([signal, logs.signal])
  // File redirection lets the CLI stop reading without terminating the app.
  spawn(['tail', '-f', '-n', '+1', consoleFile], { signal: logSignal, stdin: 'ignore', stdout: 'inherit', stderr: 'inherit' })
  try {
    await run([
      'open', '-n', '--stdout', consoleFile, '--stderr', consoleFile, app,
      // The dev launcher opens this server instead of showing its list.
      '--args', '-NitroUIDevServerURL', `http://localhost:${devServerPort}`,
    ], { signal })
    console.log('Mac app running.')
  } catch (error) {
    logs.abort()
    throw error
  }
}
