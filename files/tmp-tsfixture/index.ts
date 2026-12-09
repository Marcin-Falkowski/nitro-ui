import { value } from './platformOnly'
import { kind } from './shared'

export const n: number = value
// @ts-expect-error value comes from platformOnly.ios.ts and is a number
export const s: string = value
// Types come from the .ios file first
export const k: 'ios' = kind
