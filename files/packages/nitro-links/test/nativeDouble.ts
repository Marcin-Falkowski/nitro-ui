import { mock } from 'bun:test'

// Mirrors HybridLinking.kt in this PR: setOnURL stores the callback and replays the launch URL.
export const native = {
  launchURL: undefined as string | undefined,
  onURL: undefined as ((url: string) => void) | undefined,
  calls: [] as string[],
  launch(url: string) {
    this.launchURL = url
    this.onURL?.(url)
  },
  open(url: string) {
    this.onURL?.(url)
  },
}

mock.module('../src/specs/Linking.nitro', () => ({
  Linking: {
    openURL: async () => {},
    setOnURL(onURL?: (url: string) => void) {
      native.calls.push(onURL ? 'set' : 'clear')
      native.onURL = onURL
      const url = native.launchURL
      if (onURL !== undefined && url !== undefined) onURL(url)
    },
  },
}))
