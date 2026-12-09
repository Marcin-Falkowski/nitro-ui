import { Hello } from './Hello'
import { ProbeCard } from './Probe.widget'
import { HelperCard } from './Helper.widget'

const g = globalThis as unknown as Record<string, unknown>
g.hello = Hello
g.probe = ProbeCard
g.helper = HelperCard
