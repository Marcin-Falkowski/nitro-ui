import './sideEffect'
import { registerApp, Text } from 'nitro-ui-renderer'
import { createElement } from 'react'

export const named = 'NAMED_EXPORT_VALUE'
export default function App() { return createElement(Text, null, 'hi') }
registerApp(App)
