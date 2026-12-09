import './sideEffect'
import { registerApp } from 'nitro-ui-renderer'

;(globalThis as any).__order.push('entry')
registerApp(2)
