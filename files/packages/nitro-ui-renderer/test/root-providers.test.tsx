import { expect, test } from 'bun:test'
import { useContext } from 'react'
import { mount, Text, texts } from './listHarness'
import { RootProviders } from '../src/testing'
import { RendererContext } from '../src/contexts/RendererContext'
import { RootContext } from '../src/contexts/RootContext'
import type { ViewController } from '../src/specs/ViewController.nitro'

test('package export nitro-ui-renderer/testing resolves and exposes RootProviders', async () => {
  const mod = await import('nitro-ui-renderer/testing')
  expect(typeof mod.RootProviders).toBe('function')
  console.log('PROBE export-identical-to-relative=' + String(mod.RootProviders === RootProviders))
})

test('RootProviders nests RendererContext > RootContext with the given values', () => {
  const renderer = { createPortal: () => { throw new Error('unused') }, flushSync: (f: () => void) => f() }
  const vc = { marker: 'vc' } as unknown as ViewController
  const child = <Text>x</Text>
  const el = RootProviders({ renderer: renderer, viewController: vc, children: child }) as any
  expect(el.type).toBe(RendererContext)
  expect(el.props.value).toBe(renderer)
  const inner = el.props.children
  expect(inner.type).toBe(RootContext)
  expect(inner.props.value).toBe(vc)
  expect(inner.props.children).toBe(child)
})

test('a component rendered through RootProviders reads both contexts in the real reconciler', () => {
  const seen: { vc?: unknown; renderer?: unknown } = {}
  function Probe() {
    seen.vc = useContext(RootContext)
    seen.renderer = useContext(RendererContext)
    return <Text>probe</Text>
  }
  const m = mount()
  m.render(<Probe />)
  expect(texts(m.root)).toEqual(['probe'])
  expect(seen.renderer).toBe(m.renderer)
  expect(seen.vc).toBeDefined()
  m.unmount()
})
