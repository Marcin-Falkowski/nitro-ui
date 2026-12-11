import { defineControl, Widgets, type Widget } from 'nitro-ui-widgets'

declare function readPulseCount(): number
declare function writePulseCount(value: number): void
declare const exampleWidgets: ReadonlyArray<Widget>

export const quietModeControl = defineControl({
  kind: 'example-quiet-mode',
  type: 'toggle',
  displayName: { en: 'Quiet Mode', de: 'Ruhemodus' },
  description: 'Toggles quiet mode from Control Center or Quick Settings.',
  icon: 'moon.fill',
  tint: 'purple',
  state() {
    const quiet = Widgets.getData('example-quiet-mode') === true
    return {
      isOn: quiet,
      title: 'Quiet Mode',
      icon: quiet ? 'moon.fill' : 'sun.max.fill',
      tint: quiet ? 'purple' : 'orange',
      status: quiet ? 'Silenced' : 'Active',
    }
  },
  perform(isOn) {
    Widgets.setData('example-quiet-mode', isOn)
  },
})

export const pulseControl = defineControl({
  kind: 'example-pulse',
  type: 'button',
  displayName: 'Nitro Pulse',
  description: 'Increments a shared counter by a configurable step.',
  icon: 'bolt.fill',
  tint: '#38BDF8',
  promptsForUserConfiguration: true,
  push: true,
  parameters: [
    { name: 'step', title: 'Increment Step', type: 'number', default: 1 },
  ] as const,
  state(context) {
    const count = readPulseCount()
    return {
      title: `Pulse (${count})`,
      status: `+${context.configuration.step}`,
      icon: 'bolt.fill',
    }
  },
  perform(context) {
    writePulseCount(readPulseCount() + context.configuration.step)
  },
})

export async function misc() {
  Widgets.reloadControls('example-pulse')
  Widgets.reloadAllControls()
  const stop = Widgets.addControlPushTokenListener((event) => {
    for (const control of event.controls) {
      console.log(control.id, control.kind, control.token)
    }
  })
  Widgets.register(exampleWidgets, {
    scheme: 'myapp',
    controls: [pulseControl, quietModeControl],
  })
  if (Widgets.canPinWidgets) {
    const pinned = await Widgets.requestPin('example-visuals')
    void pinned
  }
  const updated: boolean = await Widgets.updatePreview('example-visuals')
  return [stop, updated]
}
