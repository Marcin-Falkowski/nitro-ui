import { Platform } from 'nitro-ui-core'

export const both = Platform.select({ ios: 'ios-only-value', android: 'android-only-value' })
export const withMac = Platform.select({ ios: 'ios-mac-sibling', android: 'android-mac-sibling', macos: 'mac-value' })
export const quoted = Platform.select({ 'ios': 'quoted-ios', 'android': 'quoted-android', 'macos': 'quoted-mac' })
