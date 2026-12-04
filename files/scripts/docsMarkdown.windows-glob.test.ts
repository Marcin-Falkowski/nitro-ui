import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { writeDocsMarkdown } from './docsMarkdown'

async function main() {
  const root = await mkdtemp(join(tmpdir(), 'nitro-ui-docs-test-'))
  const out = await mkdtemp(join(tmpdir(), 'nitro-ui-docs-out-'))
  const source = join(root, 'content')
  await mkdir(join(source, 'navigation'), { recursive: true })
  await writeFile(join(source, 'meta.json'), JSON.stringify({ pages: ['---Guides---', '...navigation'] }))
  await writeFile(join(source, 'navigation', 'meta.json'), JSON.stringify({ pages: ['index'] }))
  await writeFile(
    join(source, 'navigation', 'index.mdx'),
    `---\ntitle: Navigation\ndescription: Nav docs\n---\n\nHello docs.\n`,
  )

  const originalScan = Bun.Glob.prototype.scan
  Bun.Glob.prototype.scan = function patched(this: Bun.Glob, options?: Parameters<typeof originalScan>[0]) {
    const iter = originalScan.call(this, options)
    return {
      async *[Symbol.asyncIterator]() {
        for await (const file of iter as AsyncIterable<string>) {
          yield file.replaceAll('/', '\\\\')
        }
      },
    } as AsyncIterable<string>
  }

  try {
    const sections = await writeDocsMarkdown(source, out)
    if (sections.length !== 1 || sections[0]?.title !== 'Guides' || sections[0]?.pages.length !== 1) {
      throw new Error(`Unexpected sections: ${JSON.stringify(sections)}`)
    }
    const page = sections[0].pages[0]
    if (page?.path !== 'navigation.md') throw new Error(`Unexpected output path: ${page?.path}`)
    const output = await readFile(join(out, 'navigation.md'), 'utf8')
    if (!output.includes('# Navigation') || !output.includes('Hello docs.')) {
      throw new Error(`Unexpected output contents: ${output}`)
    }
    console.log('PASS', JSON.stringify({ sections, outputFile: relative(out, join(out, 'navigation.md')) }))
  } finally {
    Bun.Glob.prototype.scan = originalScan
    await rm(root, { recursive: true, force: true })
    await rm(out, { recursive: true, force: true })
  }
}

await main()
