import { beforeEach, expect, test } from 'bun:test'

class FakeTextInput {
  multiline: boolean
  text = ''
  placeholder: string | undefined
  autoCorrect: boolean | undefined = undefined
  layoutListeners = new Set<() => void>()
  textListeners = new Set<(change: { text: string; selectedTextRange?: unknown; markedTextRange?: unknown }) => void>()
  selectionListeners = new Set<(change: { text: string; selectedTextRange?: unknown; markedTextRange?: unknown }) => void>()
  beforeChange?: (edit: { currentText: string; proposedText: string }) => string

  constructor(multiline: boolean) {
    this.multiline = multiline
  }

  get selectedTextRange() { return undefined }
  get markedTextRange() { return undefined }
  get isFocused() { return false }
  setText(text: string) { this.text = text }
  setOnBeforeTextChange(callback: ((edit: { currentText: string; proposedText: string }) => string) | undefined) {
    this.beforeChange = callback
  }
  focus() { return true }
  blur() { return true }
  addOnTextChangedListener(listener: (change: { text: string; selectedTextRange?: unknown; markedTextRange?: unknown }) => void) {
    this.textListeners.add(listener)
    return { remove: () => this.textListeners.delete(listener) }
  }
  addOnSelectionChangedListener(listener: (change: { text: string; selectedTextRange?: unknown; markedTextRange?: unknown }) => void) {
    this.selectionListeners.add(listener)
    return { remove: () => this.selectionListeners.delete(listener) }
  }
  addOnLayoutInvalidatedListener(listener: () => void) {
    this.layoutListeners.add(listener)
    return { remove: () => this.layoutListeners.delete(listener) }
  }
}

const createdInputs: FakeTextInput[] = []

;(globalThis as any).NitroModulesProxy = {
  hasHybridObject() { return true },
  createHybridObject() { throw new Error('unused') },
  getAllHybridObjectNames() { return [] },
  getAllHybridObjects() { return [] },
  getHybridObjectConstructor() { throw new Error('unused') },
  getHybridClass(name: string) {
    if (name !== 'renderer.Application') throw new Error(`unexpected hybrid class ${name}`)
    return class ApplicationMock {
      static supportsShadows = true
      static createView() {
        return {
          layoutNodePtr: 1,
          appendChild() {},
          insertBefore() {},
          removeChild() {},
          getFrame() { return { x: 0, y: 0, width: 320, height: 60 } },
          setFrame() {},
          setHidden() {},
          setBackgroundColor() {},
          setBorderColor() {},
          setTranslation() {},
          setScale() {},
          setRotation() {},
          setGestureRecognizers() {},
          afterUpdate() {},
          animate() { throw new Error('unused') },
          animateSpring() { throw new Error('unused') },
          equals(other: unknown) { return other === this },
          dispose() {},
          clipsToBounds: false,
          opacity: 1,
          cornerRadius: 0,
          cornerCurve: 'circular',
          maskedCorners: ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'],
          safeAreaInsets: { top: 0, right: 0, bottom: 0, left: 0 },
          isUserInteractionEnabled: true,
          addOnLayoutInvalidatedListener(listener: () => void) {
            return { remove: () => void listener }
          },
        }
      }
      static createTextInput(multiline: boolean) {
        const input = new FakeTextInput(multiline)
        createdInputs.push(input)
        return input
      }
      static registerRoot() {}
      static reloadRuntime() {}
    }
  },
}

beforeEach(() => {
  createdInputs.length = 0
})

test('TextInput forwards autoCorrect=false to the native input', async () => {
  const React = await import('react')
  const { renderRoot } = await import('../src/renderRoot')
  const { TextInput } = await import('../src/components/TextInput/TextInput')

  renderRoot(React.createElement(TextInput, { autoCorrect: false, placeholder: 'Username' }))

  expect(createdInputs).toHaveLength(1)
  expect(createdInputs[0]?.autoCorrect).toBe(false)
})
