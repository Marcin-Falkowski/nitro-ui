import type { BundlerPluginFactory } from '../../../src/bundle'

type Options = { files: { fileName: string; source: string | number[] }[]; post?: boolean }

const emitPlugin: BundlerPluginFactory = (_context, options) => {
  const { files, post } = options as Options
  const handler = function (this: any) {
    for (const file of files) {
      const source = Array.isArray(file.source) ? new Uint8Array(file.source) : file.source
      this.emitFile({ type: 'asset', fileName: file.fileName, source })
    }
  }
  return { name: 'emit-res', generateBundle: post ? { order: 'post' as const, handler } : handler }
}

export default emitPlugin
