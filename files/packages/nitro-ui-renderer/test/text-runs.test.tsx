import { expect, test } from 'bun:test'
import { createElement } from 'react'
import { Text } from '../src/components/Text'

test('nested Text keeps outer text prop content', () => {
  const element = Text({
    text: 'Hello ',
    children: createElement(Text, { fontWeight: 'bold' }, 'world'),
  })

  expect(element.props.runs).toEqual([
    { text: 'Hello ' },
    { text: 'world', fontWeight: 'bold' },
  ])
})
