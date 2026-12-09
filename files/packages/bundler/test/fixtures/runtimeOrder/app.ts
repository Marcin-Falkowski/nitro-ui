import './sideEffect'
import { registerApp } from 'nitro-ui-renderer'

;(globalThis as any).__order.push('entry')
registerApp(1)

export const answer = 42
export default 'app-default'
