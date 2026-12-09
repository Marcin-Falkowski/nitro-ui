import { Platform } from 'nitro-ui-core'

export const os = Platform.OS === 'ios' ? 'os-ios-branch' : 'os-android-branch'
