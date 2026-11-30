import { expect, test } from '@playwright/test'
import { addCar, freshGarage, garage } from './helpers.ts'

test.beforeEach(async ({ page }) => {
  await freshGarage(page)
})

test('first visit shows the two sample cars and a summary', async ({ page }) => {
  await expect(page).toHaveTitle('vroom: your digital garage')
  await expect(garage(page).getByRole('article')).toHaveCount(2)
  await expect(page.getByRole('heading', { name: '2008 Honda Civic' })).toBeVisible()
  await expect(page.getByRole('heading', { name: '2021 Tesla Model Y' })).toBeVisible()
  await expect(page.getByTestId('stat-total')).toHaveText('2')
})

test('start and stop a car', async ({ page }) => {
  await page.getByRole('button', { name: 'Start engine: 2008 Honda Civic' }).click()
  const card = garage(page).getByRole('article', { name: '2008 Honda Civic' })
  await expect(card.getByText('Running', { exact: true })).toBeVisible()
  await expect(page.getByTestId('stat-running')).toHaveText('1')
  await expect(page.getByRole('status').filter({ hasText: 'started' })).toHaveText('2008 Honda Civic started. Vroom!')
  await card.getByRole('button', { name: 'Stop engine: 2008 Honda Civic' }).click()
  await expect(card.getByText('Parked', { exact: true })).toBeVisible()
  await expect(page.getByTestId('stat-running')).toHaveText('0')
})

test('add a car, validate it, and keep it after a reload', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a car' }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Add a car' })
  await dialog.getByRole('button', { name: 'Add to garage' }).click()
  const summary = dialog.getByRole('alert')
  await expect(summary).toContainText('Check these 3 fields')
  await expect(summary).toBeFocused()
  await summary.getByRole('link', { name: /Enter the make/ }).click()
  await expect(dialog.getByLabel('Make')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  await addCar(page, { make: 'Mazda', model: 'MX-5', year: '1990', paint: 'Racing green', nickname: 'Mia' })
  const card = garage(page).getByRole('article', { name: '1990 Mazda MX-5' })
  await expect(card).toContainText('“Mia”')
  await expect(card).toContainText('Racing green')
  await expect(garage(page).getByRole('article').first()).toHaveAccessibleName('1990 Mazda MX-5')

  await card.getByRole('button', { name: /Start engine/ }).click()
  await page.reload()
  const reloaded = garage(page).getByRole('article', { name: '1990 Mazda MX-5' })
  await expect(reloaded).toBeVisible()
  await expect(reloaded.getByText('Running', { exact: true })).toBeVisible()
})

test('edit a car', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit 2021 Tesla Model Y' }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit car' })
  await dialog.getByLabel('Model').fill('Model 3')
  await dialog.getByLabel(/^Year/).fill('2019')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('heading', { name: '2019 Tesla Model 3' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit 2019 Tesla Model 3' })).toBeFocused()
})

test('remove with undo, then empty the garage and restore samples', async ({ page }) => {
  await page.getByRole('button', { name: 'Remove 2008 Honda Civic' }).click()
  await expect(garage(page).getByRole('article')).toHaveCount(1)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(garage(page).getByRole('article')).toHaveCount(2)

  await page.getByRole('button', { name: 'Remove 2008 Honda Civic' }).click()
  await page.getByRole('button', { name: 'Remove 2021 Tesla Model Y' }).click()
  await expect(page.getByRole('heading', { name: 'Your garage is empty' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Your garage is empty' })).toBeVisible()
  await page.getByRole('button', { name: 'Restore sample cars' }).click()
  await expect(garage(page).getByRole('article')).toHaveCount(2)
})

test('search, status filter, sort and start all', async ({ page }) => {
  await addCar(page, { make: 'Volkswagen', model: 'Beetle', year: '1967', nickname: 'Herbie' })
  await page.getByRole('searchbox', { name: 'Search' }).fill('herbie')
  await expect(garage(page).getByRole('article')).toHaveCount(1)
  await expect(page.getByText('1 car of 3 shown')).toBeVisible()
  await page.getByRole('searchbox', { name: 'Search' }).fill('')

  await page.getByRole('combobox', { name: 'Sort' }).selectOption('oldest')
  await expect(garage(page).getByRole('heading').first()).toHaveText('1967 Volkswagen Beetle')

  await page.getByRole('button', { name: 'Start all' }).click()
  await expect(page.getByTestId('stat-running')).toHaveText('3')
  await page.getByRole('radio', { name: 'Parked' }).check()
  await expect(page.getByRole('heading', { name: 'No cars match' })).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(garage(page).getByRole('article')).toHaveCount(3)
  await page.getByRole('button', { name: 'Park all' }).click()
  await expect(page.getByTestId('stat-parked')).toHaveText('3')
})

test('works with the keyboard alone', async ({ page }) => {
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to your garage' })).toBeFocused()
  await page.getByRole('button', { name: 'Add a car' }).first().focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Add a car' })
  await expect(dialog).toBeVisible()
  await page.keyboard.type('Subaru')
  await page.keyboard.press('Tab')
  await page.keyboard.type('WRX')
  await page.keyboard.press('Tab')
  await page.keyboard.type('2015')
  await dialog.getByLabel(/Nickname/).focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { name: '2015 Subaru WRX' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Garage', level: 2 })).toBeFocused()
})
