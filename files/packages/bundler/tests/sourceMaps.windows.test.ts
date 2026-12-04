import { expect, test } from 'bun:test'
import { SourceMaps } from '../src/sourceMaps'

test('normalizes Windows-style relative paths before internal frame filtering and source selection', async () => {
  const maps = new SourceMaps('C:\\repo')
  const reactScript = maps.add('', {
    version: 3,
    names: [],
    sources: ['C:/repo/node_modules/react/cjs/react.development.js'],
    sourcesContent: ['throw new Error("react")'],
    mappings: 'AAAA',
  })
  const appScript = maps.add('', {
    version: 3,
    names: [],
    sources: ['C:/repo/src/App.tsx'],
    sourcesContent: ['export function App() {\n  throw new Error("app")\n}'],
    mappings: 'AAAA',
  })

  const reactUrl = reactScript.split('sourceURL=')[1]!
  const appUrl = appScript.split('sourceURL=')[1]!
  const result = await maps.symbolicate([
    'Error: boom',
    `    at react (${reactUrl}:1:1)`,
    `    at App (${appUrl}:1:1)`,
  ].join('\n'))

  expect(result.frames).toHaveLength(2)
  expect(result.frames[0]).toMatchObject({
    file: 'react/cjs/react.development.js',
    internal: true,
  })
  expect(result.frames[1]).toMatchObject({
    file: 'src/App.tsx',
    internal: false,
  })
  expect(result.source?.fileName).toBe('src/App.tsx')
  expect(result.source?.code).toContain('throw new Error("app")')
  expect(result.message).toContain('react/cjs/react.development.js:1:1')
  expect(result.message).toContain('src/App.tsx:1:1')
  expect(result.message).not.toContain('node_modules\\react')
  expect(result.message).not.toContain('src\\App.tsx')
})
