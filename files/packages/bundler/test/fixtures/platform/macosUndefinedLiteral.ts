import { Platform } from 'nitro-ui-core'

export const explicit = Platform.select({ ios: 'ios-fallback-explicit', android: 'android-x', macos: undefined })
