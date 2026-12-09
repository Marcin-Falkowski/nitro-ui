import type { ReactNode } from 'react'
import { RendererContext, type RendererContextValue } from './contexts/RendererContext'
import { RootContext } from './contexts/RootContext'
import { RootLayoutContext } from './contexts/RootLayoutContext'
import type { ViewController } from './specs/ViewController.nitro'

export interface RootProvidersProps {
  /** The renderer that owns this React root and its portals. */
  renderer: RendererContextValue
  /** The view controller hosting this React root. */
  viewController: ViewController
  children: ReactNode
}

/**
 * Provides the contexts NitroUI components need from the root they render in.
 * {@linkcode renderRoot} wraps every root in it. Test renderers render their tree in it too.
 */
export function RootProviders(props: RootProvidersProps): ReactNode {
  return (
    <RendererContext.Provider value={props.renderer}>
      <RootContext.Provider value={props.viewController}>
        <RootLayoutContext.Provider value={props.renderer.requestLayout}>{props.children}</RootLayoutContext.Provider>
      </RootContext.Provider>
    </RendererContext.Provider>
  )
}
