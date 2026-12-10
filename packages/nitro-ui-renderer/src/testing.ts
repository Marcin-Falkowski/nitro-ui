/**
 * For renderers that render NitroUI components without `renderRoot`, such as test renderers.
 * Apps don't need these exports.
 */
export { RootProviders, type RootProvidersProps } from './RootProviders'
export type { RootViewController } from './contexts/RootContext'
export type { RendererContextValue } from './contexts/RendererContext'
export type { ReactRoot } from './types/ReactRoot'
