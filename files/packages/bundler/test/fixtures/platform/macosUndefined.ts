import { Platform } from 'nitro-ui-core'

export const value = Platform.select({ ios: 'ios-c', android: 'android-c', macos: undefined })
