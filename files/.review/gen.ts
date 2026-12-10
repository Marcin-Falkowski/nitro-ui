import { mkdirSync } from 'node:fs'
import { widgetsSwiftSource } from '../packages/nitro-ui-cli/src/widgets.ts'

const out = process.argv[2] ?? '.review/out'
mkdirSync(out, { recursive: true })
const agenda = { kind: 'agenda', displayName: 'Agenda', description: 'Next events', families: ['small', 'medium'] }
const weather = {
  kind: 'weather',
  displayName: { en: 'Weather', de: 'Wetter' },
  description: 'Forecast',
  families: ['small'],
  parameters: [
    { name: 'city', title: 'City', type: 'string', default: 'Paris' },
    { name: 'units', title: 'Units', type: 'enum', default: 'c', options: [{ value: 'c', title: 'Celsius' }, { value: 'f', title: 'Fahrenheit' }] },
  ],
}
await Bun.write(`${out}/plain.swift`, widgetsSwiftSource([agenda] as any))
await Bun.write(`${out}/intents.swift`, widgetsSwiftSource([agenda, weather] as any))
console.log('generated plain.swift and intents.swift')
