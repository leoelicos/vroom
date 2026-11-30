import { expect, test } from '@playwright/test'
import { expectNoAxeViolations, freshGarage } from './helpers.ts'

test.use({ reducedMotion: 'reduce' })

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme })

    test('garage, running car, toast and empty states have no axe violations', async ({ page }) => {
      await freshGarage(page)
      await expectNoAxeViolations(page)
      await page.getByRole('button', { name: 'Start engine: 2008 Honda Civic' }).click()
      await page.getByRole('button', { name: 'Remove 2021 Tesla Model Y' }).click()
      await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible()
      await expectNoAxeViolations(page)
      await page.getByRole('searchbox', { name: 'Search' }).fill('zzz')
      await expect(page.getByRole('heading', { name: 'No cars match' })).toBeVisible()
      await expectNoAxeViolations(page)
    })

    test('add-car dialog, with and without errors, has no axe violations', async ({ page }) => {
      await freshGarage(page)
      await page.getByRole('button', { name: 'Add a car' }).first().click()
      const dialog = page.getByRole('dialog', { name: 'Add a car' })
      await expect(dialog).toBeVisible()
      await expectNoAxeViolations(page)
      await dialog.getByRole('button', { name: 'Add to garage' }).click()
      await expect(dialog.getByRole('alert')).toBeVisible()
      await expectNoAxeViolations(page)
    })
  })
}

test('explicit dark theme toggle passes axe', async ({ page }) => {
  await freshGarage(page)
  await page.getByRole('button', { name: /Colour theme: Auto/ }).click()
  await page.getByRole('button', { name: /Colour theme: Light/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expectNoAxeViolations(page)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('interactive targets are at least 24 by 24 CSS pixels', async ({ page }) => {
  await freshGarage(page)
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, select, input:not([type=radio]), .segment, .paint-option')]
      .filter((el) => el.offsetParent !== null)
      .map((el) => ({ el: el.outerHTML.slice(0, 60), ...el.getBoundingClientRect().toJSON() }))
      .filter((r: { width: number; height: number }) => r.width < 24 || r.height < 24),
  )
  expect(small).toEqual([])
})
