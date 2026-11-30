import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

export async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
  ).toEqual([])
}

export async function assertNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => ({
    html: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.body.clientWidth,
  }))
  expect(overflow.html, `html overflowed by ${overflow.html}px`).toBeLessThanOrEqual(0)
  expect(overflow.body, `body overflowed by ${overflow.body}px`).toBeLessThanOrEqual(0)
}

export async function freshGarage(page: Page) {
  await page.goto('./')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

export function garage(page: Page) {
  return page.getByRole('list', { name: 'Garage' })
}

export async function addCar(
  page: Page,
  car: { make: string; model: string; year: string; paint?: string; nickname?: string },
) {
  await page.getByRole('button', { name: 'Add a car' }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Add a car' })
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('Make').fill(car.make)
  await dialog.getByLabel('Model').fill(car.model)
  await dialog.getByLabel(/^Year/).fill(car.year)
  if (car.paint) await dialog.getByRole('radio', { name: car.paint }).check()
  if (car.nickname) await dialog.getByLabel(/Nickname/).fill(car.nickname)
  await dialog.getByRole('button', { name: 'Add to garage' }).click()
  await expect(dialog).toBeHidden()
}

export const isDesktop = (projectName: string) => projectName === 'desktop'
