// The bundler sets __DEV__ in app builds, and tests run without it.
Object.defineProperty(globalThis, '__DEV__', { value: true })

// Minimal Nitro runtime stub so generated hybrid modules can load in unit tests.
Object.defineProperty(globalThis, 'NitroModulesProxy', {
  value: {
    createHybridObject() {
      throw new Error('Unexpected Nitro hybrid creation in unit test')
    },
  },
  configurable: true,
})
