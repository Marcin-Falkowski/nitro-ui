import './sideEffect'
import { registerApp, Text } from 'nitro-ui-renderer'
import { createElement } from 'react'

registerApp(() => createElement(Text, null, 'hi'))
