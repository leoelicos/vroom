import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { addCar, freshGarage, isDesktop } from './helpers.ts'

const OUT_DIR = process.env.SCREENSHOT_DIR ?? '/workspace/report-vroom'

test('write 320 and 1280 screenshots', async ({ page }) => {
  test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to write report screenshots')
  test.skip(!isDesktop(test.info().project.name), 'screenshots run once on the desktop project')
  await mkdir(OUT_DIR, { recursive: true })
  for (const [width, height] of [
    [320, 720],
    [1280, 800],
  ] as const) {
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
      await page.setViewportSize({ width, height })
      await freshGarage(page)
      await addCar(page, { make: 'Volkswagen', model: 'Beetle', year: '1967', paint: 'Electric blue', nickname: 'Herbie' })
      await page.getByRole('button', { name: 'Start engine: 1967 Volkswagen Beetle' }).click()
      await expect(page.getByTestId('stat-running')).toHaveText('1')
      await page.screenshot({ path: path.join(OUT_DIR, `vroom-${width}-${scheme}.png`), fullPage: true })
    }
    await page.emulateMedia({ colorScheme: 'light' })
    await page.getByRole('button', { name: 'Add a car' }).first().click()
    await page.getByRole('dialog').getByRole('button', { name: 'Add to garage' }).click()
    await page.screenshot({ path: path.join(OUT_DIR, `vroom-${width}-dialog.png`) })
    await page.keyboard.press('Escape')
  }
})
