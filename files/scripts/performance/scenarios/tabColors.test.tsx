import { it } from 'nitro-ui-harness'
import { prepareTabColors } from './tabColors'

it('tab colors scenario updates native colors after rerender', async () => {
  const scenario = await prepareTabColors()
  await scenario.run()
  scenario.verify()
})
