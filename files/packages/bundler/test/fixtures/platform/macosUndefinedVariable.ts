import { Platform } from 'nitro-ui-core'

export function pick(maybe: string | undefined) {
  return Platform.select({ ios: 'ios-fallback-variable', android: 'android-y', macos: maybe })
}
