import { expect, test } from 'bun:test'
import { createRef } from 'react'
import { renderRoot } from '../src/renderRoot'
import { TextInput } from '../src/components/TextInput/TextInput'
import type { TextInput as NativeTextInput } from '../src/specs/TextInput/TextInput.nitro'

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
;(globalThis as { NitroModules: Record<string, unknown> }).NitroModules = {
  HybridApplication: {
    supportsShadows: true,
    createView() {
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
      }
    },
    createTextInput(multiline: boolean) {
      const input = new FakeTextInput(multiline)
      createdInputs.push(input)
      return input
    },
    registerRoot() {},
    reloadRuntime() {},
  },
}

test('TextInput forwards autoCorrect=false to the native input', () => {
  createdInputs.length = 0
  const ref = createRef<NativeTextInput>()

  renderRoot(<TextInput ref={ref} autoCorrect={false} placeholder="Username" />)

  expect(createdInputs).toHaveLength(1)
  expect(createdInputs[0]?.autoCorrect).toBe(false)
})
