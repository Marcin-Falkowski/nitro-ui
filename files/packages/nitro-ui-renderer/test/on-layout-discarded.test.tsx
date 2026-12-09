import { expect, test } from 'bun:test'
import { Component, type ReactNode } from 'react'
import { FakeView } from './listHarness'
const { createNitroRenderer } = await import('../src/NitroRendererHostConfig')
const { View } = await import('../src/components/View')

function mountRoot() {
  const root = new FakeView('root')
  const renderer = createNitroRenderer(root)
  const reconciler = renderer.reconciler
  const caught: unknown[] = []
  const record = (error: unknown) => { caught.push(error) }
  const noop = () => {}
  const fiber = reconciler.createContainer({ rootView: root }, 1, null, false, false, 'test', record, record, noop, noop, null)
  return {
    caught: caught,
    render(content: ReactNode) {
      reconciler.updateContainerSync(content, fiber, null, null)
      reconciler.flushSyncWork()
    },
  }
}

const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}

function Thrower(): ReactNode {
  throw new Error('render failed on purpose')
}

test('control: a mounted view reports its frame once', async () => {
  const app = mountRoot()
  const mounted: unknown[] = []
  app.render(<View><View onLayout={(frame) => { mounted.push(frame) }} /></View>)
  await settle()
  console.log('control', JSON.stringify({ mounted: mounted }))
  expect(mounted).toHaveLength(1)
})

test('a view from a discarded render never reports onLayout', async () => {
  const app = mountRoot()
  const orphan: unknown[] = []
  const sibling: unknown[] = []
  app.render(
    <View>
      <View onLayout={(frame) => { sibling.push(frame) }} />
      <Boundary>
        <View onLayout={(frame) => { orphan.push(frame) }} />
        <Thrower />
      </Boundary>
    </View>,
  )
  await settle()
  // A second commit and layout pass, to see whether the leaked subscription is still scanned.
  app.render(
    <View>
      <View layout={{ height: 5 }} onLayout={(frame) => { sibling.push(frame) }} />
      <Boundary>
        <View onLayout={(frame) => { orphan.push(frame) }} />
        <Thrower />
      </Boundary>
    </View>,
  )
  await settle()
  console.log('discarded', JSON.stringify({ caughtErrors: app.caught.length, siblingCalls: sibling.length, orphanCalls: orphan.length, orphanFrames: orphan }))
  expect(app.caught.length).toBeGreaterThan(0)
  expect(orphan).toEqual([])
})
