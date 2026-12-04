import { beforeEach, expect, mock, test } from 'bun:test'
import React from 'react'
import { render, Text, TextInput, View } from '../src'
import { Application, Label } from '../src/hybrids'

class FakeTextInput {
  accessible = false
  ariaLabel: string | undefined
  placeholder: string | undefined
  text = ''
  isUserInteractionEnabled = true
  setText(value: string) { this.text = value }
}

beforeEach(() => {
  mock.restore()
})

test('View accessible defaults false and aria-label forwards and clears', () => {
  const root = new ViewController()
  const tree = render(
    <View accessible aria-label="group label" />,
    root,
  )

  const native = root.view.children[0] as TestNativeView
  expect(native.accessible).toBe(true)
  expect(native.ariaLabel).toBe('group label')

  tree.render(<View />)
  expect(native.accessible).toBe(false)
  expect(native.ariaLabel).toBeUndefined()
})

test('Text defaults accessible true and can be disabled explicitly', () => {
  const root = new ViewController()
  const tree = render(<Text>Inbox</Text>, root)

  const native = root.view.children[0] as Label
  expect(native.accessible).toBe(true)

  tree.render(<Text accessible={false}>Inbox</Text>)
  expect(native.accessible).toBe(false)
})

test('TextInput defaults accessible true and forwards aria-label', () => {
  const createTextInput = mock(() => new FakeTextInput())
  Application.createTextInput = createTextInput as typeof Application.createTextInput

  const root = new ViewController()
  render(<TextInput value="" onChangeText={() => {}} aria-label="message field" />, root)

  expect(createTextInput).toHaveBeenCalledTimes(1)
  const input = createTextInput.mock.results[0]!.value as FakeTextInput
  expect(input.accessible).toBe(true)
  expect(input.ariaLabel).toBe('message field')
})
