import { afterEach, expect, test } from 'bun:test'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { writeDocsMarkdown } from './docsMarkdown'

const originalScan = Bun.Glob.prototype.scan

afterEach(() => {
  Bun.Glob.prototype.scan = originalScan
})

test('writeDocsMarkdown handles Windows-style Glob paths', async () => {
  const root = await mkdtemp(join(tmpdir(), 'nitro-ui-docs-test-'))
  const out = await mkdtemp(join(tmpdir(), 'nitro-ui-docs-out-'))
  try {
    const source = join(root, 'content')
    await mkdir(join(source, 'navigation'), { recursive: true })
    await writeFile(join(source, 'meta.json'), JSON.stringify({ pages: ['---Guides---', '...navigation'] }))
    await writeFile(join(source, 'navigation', 'meta.json'), JSON.stringify({ pages: ['index'] }))
    await writeFile(
      join(source, 'navigation', 'index.mdx'),
      `---\ntitle: Navigation\ndescription: Nav docs\n---\n\nHello docs.\n`,
    )

    Bun.Glob.prototype.scan = function patched(this: Bun.Glob, options?: Parameters<typeof originalScan>[0]) {
      const iter = originalScan.call(this, options)
      return {
        async *[Symbol.asyncIterator]() {
          for await (const file of iter as AsyncIterable<string>) {
            yield file.replaceAll('/', '\\')
          }
        },
      } as AsyncIterable<string>
    }

    const sections = await writeDocsMarkdown(source, out)
    expect(sections).toEqual([
      {
        title: 'Guides',
        pages: [
          {
            title: 'Navigation',
            description: 'Nav docs',
            path: 'navigation.md',
          },
        ],
      },
    ])

    const output = await readFile(join(out, 'navigation.md'), 'utf8')
    expect(output).toContain('# Navigation')
    expect(output).toContain('Hello docs.')
  } finally {
    await rm(root, { recursive: true, force: true })
    await rm(out, { recursive: true, force: true })
  }
})
