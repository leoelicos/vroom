/**
 * Garage domain: cars, the reducer that changes them, validation and views.
 * Pure functions only, so everything here is unit tested without a DOM.
 */

export const PAINTS = [
  { id: 'red', label: 'Rosso red', hex: '#d62828' },
  { id: 'orange', label: 'Sunset orange', hex: '#f77f00' },
  { id: 'yellow', label: 'Taxi yellow', hex: '#fcbf49' },
  { id: 'green', label: 'Racing green', hex: '#2a9d8f' },
  { id: 'blue', label: 'Electric blue', hex: '#3a86ff' },
  { id: 'purple', label: 'Ultra violet', hex: '#8338ec' },
  { id: 'silver', label: 'Liquid silver', hex: '#adb5bd' },
  { id: 'black', label: 'Midnight black', hex: '#343a40' },
  { id: 'white', label: 'Pearl white', hex: '#f8f9fa' },
] as const

export type PaintId = (typeof PAINTS)[number]['id']

export interface Car {
  id: string
  make: string
  model: string
  year: number
  paint: PaintId
  nickname: string
  isRunning: boolean
  /** Epoch ms when added, used for "recently added" sort. */
  addedAt: number
  /** Epoch ms of the last ignition, or null if never started. */
  startedAt: number | null
}

export interface GarageState {
  cars: Car[]
}

export interface CarInput {
  make: string
  model: string
  year: string
  paint: string
  nickname: string
}

export type GarageAction =
  | { type: 'add'; car: Car }
  | { type: 'update'; id: string; changes: Pick<Car, 'make' | 'model' | 'year' | 'paint' | 'nickname'> }
  | { type: 'remove'; id: string }
  | { type: 'restore'; car: Car; index: number }
  | { type: 'start'; id: string; at: number }
  | { type: 'stop'; id: string }
  | { type: 'startAll'; at: number }
  | { type: 'stopAll' }
  | { type: 'reset'; cars: Car[] }

export const POPULAR_MAKES = [
  'Audi', 'BMW', 'BYD', 'Chevrolet', 'Ferrari', 'Ford', 'Holden', 'Honda', 'Hyundai', 'Kia', 'Lamborghini',
  'Mazda', 'Mercedes-Benz', 'Mitsubishi', 'Nissan', 'Porsche', 'Subaru', 'Tesla', 'Toyota', 'Volkswagen', 'Volvo',
]

export const FIRST_CAR_YEAR = 1886
export const MAX_TEXT = 40

export function maxYear(now: Date = new Date()): number {
  return now.getFullYear() + 1
}

export function isPaintId(value: string): value is PaintId {
  return PAINTS.some((p) => p.id === value)
}

export function paintOf(id: PaintId) {
  return PAINTS.find((p) => p.id === id) ?? PAINTS[0]
}

/** The two cars the 2023 original shipped with, so the garage is never empty on first visit. */
export function sampleCars(now = Date.now()): Car[] {
  return [
    { id: 'sample-civic', make: 'Honda', model: 'Civic', year: 2008, paint: 'red', nickname: 'Old faithful', isRunning: false, addedAt: now - 2, startedAt: null },
    { id: 'sample-model-y', make: 'Tesla', model: 'Model Y', year: 2021, paint: 'white', nickname: '', isRunning: false, addedAt: now - 1, startedAt: null },
  ]
}

export function garageReducer(state: GarageState, action: GarageAction): GarageState {
  switch (action.type) {
    case 'add':
      return { cars: [...state.cars, action.car] }
    case 'update':
      return { cars: state.cars.map((c) => (c.id === action.id ? { ...c, ...action.changes } : c)) }
    case 'remove':
      return { cars: state.cars.filter((c) => c.id !== action.id) }
    case 'restore': {
      if (state.cars.some((c) => c.id === action.car.id)) return state
      const cars = [...state.cars]
      const index = Math.max(0, Math.min(action.index, cars.length))
      cars.splice(index, 0, action.car)
      return { cars }
    }
    case 'start':
      return {
        cars: state.cars.map((c) => (c.id === action.id && !c.isRunning ? { ...c, isRunning: true, startedAt: action.at } : c)),
      }
    case 'stop':
      return { cars: state.cars.map((c) => (c.id === action.id && c.isRunning ? { ...c, isRunning: false } : c)) }
    case 'startAll':
      return { cars: state.cars.map((c) => (c.isRunning ? c : { ...c, isRunning: true, startedAt: action.at })) }
    case 'stopAll':
      return { cars: state.cars.map((c) => (c.isRunning ? { ...c, isRunning: false } : c)) }
    case 'reset':
      return { cars: action.cars }
  }
}

export type FieldErrors = Partial<Record<keyof CarInput, string>>

export type ValidationResult =
  | { ok: true; value: Pick<Car, 'make' | 'model' | 'year' | 'paint' | 'nickname'> }
  | { ok: false; errors: FieldErrors }

export function tidy(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

export function validateCar(input: CarInput, now: Date = new Date()): ValidationResult {
  const errors: FieldErrors = {}
  const make = tidy(input.make)
  const model = tidy(input.model)
  const nickname = tidy(input.nickname)
  const yearText = input.year.trim()
  const top = maxYear(now)

  if (!make) errors.make = 'Enter the make, for example Toyota.'
  else if (make.length > MAX_TEXT) errors.make = `Make must be ${MAX_TEXT} characters or fewer.`

  if (!model) errors.model = 'Enter the model, for example Corolla.'
  else if (model.length > MAX_TEXT) errors.model = `Model must be ${MAX_TEXT} characters or fewer.`

  let year = Number.NaN
  if (!yearText) errors.year = 'Enter the year, for example 2019.'
  else if (!/^\d{4}$/.test(yearText)) errors.year = 'Year must be 4 digits, for example 2019.'
  else {
    year = Number(yearText)
    if (year < FIRST_CAR_YEAR || year > top) errors.year = `Year must be between ${FIRST_CAR_YEAR} and ${top}.`
  }

  if (!isPaintId(input.paint)) errors.paint = 'Choose a paint colour.'
  if (nickname.length > MAX_TEXT) errors.nickname = `Nickname must be ${MAX_TEXT} characters or fewer.`

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return { ok: true, value: { make, model, year, paint: input.paint as PaintId, nickname } }
}

export type StatusFilter = 'all' | 'running' | 'parked'
export type SortKey = 'added' | 'newest' | 'oldest' | 'make'

export const SORT_LABELS: Record<SortKey, string> = {
  added: 'Recently added',
  newest: 'Year: newest first',
  oldest: 'Year: oldest first',
  make: 'Make: A to Z',
}

export function carTitle(car: Pick<Car, 'make' | 'model' | 'year'>): string {
  return `${car.year} ${car.make} ${car.model}`
}

export function visibleCars(cars: readonly Car[], query: string, status: StatusFilter, sort: SortKey): Car[] {
  const terms = tidy(query).toLowerCase().split(' ').filter(Boolean)
  const filtered = cars.filter((car) => {
    if (status === 'running' && !car.isRunning) return false
    if (status === 'parked' && car.isRunning) return false
    if (terms.length === 0) return true
    const haystack = `${car.make} ${car.model} ${car.year} ${car.nickname} ${paintOf(car.paint).label}`.toLowerCase()
    return terms.every((t) => haystack.includes(t))
  })
  const byMake = (a: Car, b: Car) => a.make.localeCompare(b.make) || a.model.localeCompare(b.model) || a.year - b.year
  const sorters: Record<SortKey, (a: Car, b: Car) => number> = {
    added: (a, b) => b.addedAt - a.addedAt,
    newest: (a, b) => b.year - a.year || byMake(a, b),
    oldest: (a, b) => a.year - b.year || byMake(a, b),
    make: byMake,
  }
  return filtered.toSorted(sorters[sort])
}

export interface GarageStats {
  total: number
  running: number
  parked: number
  averageAge: number | null
}

export function garageStats(cars: readonly Car[], now: Date = new Date()): GarageStats {
  const running = cars.filter((c) => c.isRunning).length
  const averageAge =
    cars.length === 0 ? null : Math.round(cars.reduce((sum, c) => sum + (now.getFullYear() - c.year), 0) / cars.length)
  return { total: cars.length, running, parked: cars.length - running, averageAge }
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `car-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
