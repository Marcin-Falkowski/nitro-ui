import { ignoreAllLogs as rendererIgnoreAllLogs, ignoreLogs as rendererIgnoreLogs } from 'nitro-ui-renderer'
import { ignoreAllLogs, ignoreLogs } from 'nitro-ui-runtime'

export const sameIgnoreLogs = rendererIgnoreLogs === ignoreLogs
export const sameIgnoreAllLogs = rendererIgnoreAllLogs === ignoreAllLogs
ignoreLogs(['x'])
