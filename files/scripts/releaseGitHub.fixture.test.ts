import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { cp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { test, expect } from 'bun:test'

function git(cwd: string, ...args: string[]) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
}

test('release notes omit repository-only commits by type or area', async () => {
  const repo = mkdtempSync(join(tmpdir(), 'release-notes-'))
  mkdirSync(join(repo, 'scripts', 'release-notes'), { recursive: true })
  mkdirSync(join(repo, 'packages', 'nitro-ui-cli', 'src'), { recursive: true })

  writeFileSync(join(repo, 'package.json'), JSON.stringify({ name: 'fixture', type: 'module' }))
  await cp(join(process.cwd(), 'scripts', 'releaseGitHub.ts'), join(repo, 'scripts', 'releaseGitHub.ts'))
  writeFileSync(join(repo, 'packages', 'nitro-ui-cli', 'src', 'run.ts'), 'export async function run(): Promise<void> {}\n')
  writeFileSync(join(repo, 'scripts', 'release-notes', '0.2.0.md'), 'Fixture intro\n')

  const nodeModules = join(process.cwd(), 'node_modules')
  try {
    await cp(nodeModules, join(repo, 'node_modules'), { recursive: true, dereference: false })
  } catch {
    // Bun may resolve from the workspace root when available.
  }

  git(repo, 'init')
  git(repo, 'config', 'user.name', 'Test User')
  git(repo, 'config', 'user.email', 'test@example.com')
  git(repo, 'add', '.')
  git(repo, 'commit', '-m', 'chore: initial')
  git(repo, 'tag', 'v0.1.0')

  writeFileSync(join(repo, 'visible.txt'), '1\n')
  git(repo, 'add', '.')
  git(repo, 'commit', '-m', 'feat(renderer/list): visible nested feature (#101)')

  writeFileSync(join(repo, 'invisible-type.txt'), '1\n')
  git(repo, 'add', '.')
  git(repo, 'commit', '-m', 'docs(navigation): hidden docs update (#102)')

  writeFileSync(join(repo, 'invisible-area.txt'), '1\n')
  git(repo, 'add', '.')
  git(repo, 'commit', '-m', 'fix(ci): hidden ci fix (#103)')

  writeFileSync(join(repo, 'invisible-root-scope.txt'), '1\n')
  git(repo, 'add', '.')
  git(repo, 'commit', '-m', 'feat(release/tooling): hidden release tooling (#104)')

  writeFileSync(join(repo, 'visible-fix.txt'), '1\n')
  git(repo, 'add', '.')
  git(repo, 'commit', '-m', 'fix(android): visible android fix (#105)')

  const mod = await import(`file://${join(repo, 'scripts', 'releaseGitHub.ts')}?t=${Date.now()}`)
  const result = await mod.releaseNotes('0.2.0')

  expect(result.notes).toContain('Fixture intro')
  expect(result.notes).toContain('## Features')
  expect(result.notes).toContain('## Fixes')
  expect(result.notes).toContain('- **Renderer**')
  expect(result.notes).toContain('  - **List**')
  expect(result.notes).toContain('visible nested feature')
  expect(result.notes).toContain('visible android fix')

  expect(result.notes).not.toContain('hidden docs update')
  expect(result.notes).not.toContain('hidden ci fix')
  expect(result.notes).not.toContain('hidden release tooling')
  expect(result.notes).not.toContain('## Documentation')
})
