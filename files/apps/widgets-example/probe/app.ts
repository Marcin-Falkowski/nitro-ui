import { ProbeView } from './Probe.widget'
import { PlainView } from './Plain'

;(globalThis as any).probe = [ProbeView, PlainView]
