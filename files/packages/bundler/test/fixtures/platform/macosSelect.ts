import { Platform } from 'nitro-ui-core'

export const withMac = Platform.select({ ios: 'ios-a', android: 'android-a', macos: 'macos-a' })
export const withoutMac = Platform.select({ ios: 'ios-b', android: 'android-b' })
export const os = Platform.OS
