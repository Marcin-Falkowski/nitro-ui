// Stands in for an app module that calls console.log / setTimeout at the top level.
(globalThis as any).__order.push('sideEffect')
export {}
