import { expect, test } from '@playwright/test'
import { addCar, assertNoHorizontalScroll, freshGarage, isDesktop } from './helpers.ts'

for (const width of [320, 375, 768, 1280]) {
  test(`no horizontal scroll at ${width}px, including the dialog and long names`, async ({ page }) => {
    test.skip(!isDesktop(test.info().project.name), 'viewport sweep runs once, on the desktop project')
    await page.setViewportSize({ width, height: 800 })
    await freshGarage(page)
    await assertNoHorizontalScroll(page)
    await addCar(page, {
      make: 'Lamborghini',
      model: 'Supercalifragilisticexpialidocious',
      year: '2024',
      nickname: 'Averyveryverylongunbrokennickname',
    })
    await assertNoHorizontalScroll(page)
    await page.getByRole('button', { name: 'Add a car' }).first().click()
    await page.getByRole('dialog').getByRole('button', { name: 'Add to garage' }).click()
    await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible()
    await assertNoHorizontalScroll(page)
    const box = await page.getByRole('dialog').boundingBox()
    expect(box && box.x >= 0 && box.x + box.width <= width).toBe(true)
  })
}

test('mobile device: core flow works on a phone @mobile', async ({ page }) => {
  await freshGarage(page)
  await assertNoHorizontalScroll(page)
  await page.getByRole('button', { name: 'Start engine: 2021 Tesla Model Y' }).click()
  await expect(page.getByTestId('stat-running')).toHaveText('1')
})
