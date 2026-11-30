import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App.tsx'
import { STORAGE_KEY } from './lib/storage.ts'

function setup() {
  const user = userEvent.setup()
  render(<App />)
  return { user }
}

const garage = () => screen.getByRole('list', { name: 'Garage' })
const cards = () => within(garage()).getAllByRole('article')

describe('App', () => {
  it('starts with the two sample cars, parked', () => {
    setup()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('one tap from ignition')
    expect(cards().map((c) => within(c).getByRole('heading').textContent)).toEqual([
      '2021 Tesla Model Y',
      '2008 Honda Civic',
    ])
    expect(screen.getByTestId('stat-total')).toHaveTextContent('2')
    expect(screen.getByTestId('stat-running')).toHaveTextContent('0')
  })

  it('starts and stops a car, updating status, stats and the announcer', async () => {
    const { user } = setup()
    const start = screen.getByRole('button', { name: 'Start engine: 2008 Honda Civic' })
    await user.click(start)
    const stop = screen.getByRole('button', { name: 'Stop engine: 2008 Honda Civic' })
    expect(stop).toHaveTextContent('Stop engine')
    expect(screen.getByTestId('stat-running')).toHaveTextContent('1')
    await waitFor(() => expect(screen.getByTestId('announcer')).toHaveTextContent('2008 Honda Civic started.'))
    await user.click(stop)
    expect(screen.getByTestId('stat-running')).toHaveTextContent('0')
  })

  it('starts all and parks all', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Start all' }))
    expect(screen.getByTestId('stat-running')).toHaveTextContent('2')
    await user.click(screen.getByRole('button', { name: 'Park all' }))
    expect(screen.getByTestId('stat-parked')).toHaveTextContent('2')
  })

  it('shows an error summary and inline errors for an empty form, then adds a car', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: /Add a car/ }))
    const dialog = screen.getByRole('dialog', { name: 'Add a car' })
    await user.click(within(dialog).getByRole('button', { name: 'Add to garage' }))
    const summary = within(dialog).getByRole('alert')
    expect(summary).toHaveTextContent('Check these 3 fields')
    expect(summary).toHaveFocus()
    expect(within(dialog).getByLabelText('Make')).toHaveAttribute('aria-invalid', 'true')

    await user.type(within(dialog).getByLabelText('Make'), 'Mazda')
    await user.type(within(dialog).getByLabelText('Model'), 'MX-5')
    await user.type(within(dialog).getByLabelText(/^Year/), '1990')
    await user.click(within(dialog).getByLabelText('Racing green'))
    await user.type(within(dialog).getByLabelText(/Nickname/), 'Mia')
    await user.click(within(dialog).getByRole('button', { name: 'Add to garage' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const first = cards()[0]
    expect(first).toBeDefined()
    expect(within(first!).getByRole('heading')).toHaveTextContent('1990 Mazda MX-5')
    expect(first).toHaveTextContent('“Mia”')
    expect(first).toHaveTextContent('Racing green')
    expect(screen.getByTestId('stat-total')).toHaveTextContent('3')
  })

  it('rejects an out-of-range year', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: /Add a car/ }))
    const dialog = screen.getByRole('dialog')
    await user.type(within(dialog).getByLabelText('Make'), 'Benz')
    await user.type(within(dialog).getByLabelText('Model'), 'Patent')
    await user.type(within(dialog).getByLabelText(/^Year/), '1800')
    await user.click(within(dialog).getByRole('button', { name: 'Add to garage' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Year must be between 1886')
  })

  it('edits a car', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Edit 2021 Tesla Model Y' }))
    const dialog = screen.getByRole('dialog', { name: 'Edit car' })
    const model = within(dialog).getByLabelText('Model')
    expect(model).toHaveValue('Model Y')
    await user.clear(model)
    await user.type(model, 'Model 3')
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))
    expect(screen.getByRole('heading', { name: '2021 Tesla Model 3' })).toBeInTheDocument()
  })

  it('cancelling the dialog changes nothing', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: /Add a car/ }))
    await user.type(within(screen.getByRole('dialog')).getByLabelText('Make'), 'Kia')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(cards()).toHaveLength(2)
  })

  it('removes a car with undo', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Remove 2008 Honda Civic' }))
    expect(cards()).toHaveLength(1)
    expect(screen.getByRole('group', { name: 'Car removed' })).toHaveTextContent('Removed 2008 Honda Civic')
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(cards()).toHaveLength(2)
    expect(screen.queryByRole('group', { name: 'Car removed' })).not.toBeInTheDocument()
  })

  it('shows the empty garage and restores samples', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Remove 2008 Honda Civic' }))
    await user.click(screen.getByRole('button', { name: 'Remove 2021 Tesla Model Y' }))
    expect(screen.getByRole('heading', { name: 'Your garage is empty' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Restore sample cars' }))
    expect(cards()).toHaveLength(2)
  })

  it('searches, filters by status and clears filters', async () => {
    const { user } = setup()
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'tesla')
    expect(cards()).toHaveLength(1)
    expect(screen.getByText('1 car of 2 shown')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Running' }))
    expect(screen.getByRole('heading', { name: 'No cars match' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(cards()).toHaveLength(2)
    expect(screen.getByRole('radio', { name: 'All' })).toBeChecked()
  })

  it('sorts by year', async () => {
    const { user } = setup()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Sort' }), 'oldest')
    expect(within(cards()[0]!).getByRole('heading')).toHaveTextContent('2008 Honda Civic')
  })

  it('persists the garage to localStorage and reloads it', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Start engine: 2008 Honda Civic' }))
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as { cars: { make: string; isRunning: boolean }[] }
    expect(saved.cars.find((c) => c.make === 'Honda')?.isRunning).toBe(true)
  })

  it('cycles the colour theme and remembers it', async () => {
    const { user } = setup()
    const toggle = screen.getByRole('button', { name: /Colour theme: Auto/ })
    await user.click(toggle)
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
    await user.click(screen.getByRole('button', { name: /Colour theme: Light/ }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('vroom:theme')).toBe('dark')
    await user.click(screen.getByRole('button', { name: /Colour theme: Dark/ }))
    expect(document.documentElement).not.toHaveAttribute('data-theme')
  })
})
