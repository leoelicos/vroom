import { isPaintId, sampleCars, type Car, type GarageState } from './garage.ts'

export const STORAGE_KEY = 'vroom:garage:v1'

function isCar(value: unknown): value is Car {
  if (typeof value !== 'object' || value === null) return false
  const c = value as Record<string, unknown>
  return (
    typeof c.id === 'string' &&
    typeof c.make === 'string' &&
    typeof c.model === 'string' &&
    typeof c.year === 'number' &&
    Number.isInteger(c.year) &&
    typeof c.paint === 'string' &&
    isPaintId(c.paint) &&
    typeof c.nickname === 'string' &&
    typeof c.isRunning === 'boolean' &&
    typeof c.addedAt === 'number' &&
    (c.startedAt === null || typeof c.startedAt === 'number')
  )
}

/** Parse stored JSON defensively: bad or foreign data never crashes the app. */
export function parseGarage(raw: string | null): GarageState | null {
  if (raw === null) return null
  try {
    const data: unknown = JSON.parse(raw)
    if (typeof data !== 'object' || data === null) return null
    const cars = (data as { cars?: unknown }).cars
    if (!Array.isArray(cars)) return null
    const seen = new Set<string>()
    const valid = cars.filter(isCar).filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)))
    return { cars: valid }
  } catch {
    return null
  }
}

export function loadGarage(storage: Pick<Storage, 'getItem'> | undefined = safeStorage()): GarageState {
  const parsed = storage ? parseGarage(storage.getItem(STORAGE_KEY)) : null
  return parsed ?? { cars: sampleCars() }
}

export function saveGarage(state: GarageState, storage: Pick<Storage, 'setItem'> | undefined = safeStorage()): boolean {
  if (!storage) return false
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, cars: state.cars }))
    return true
  } catch {
    return false
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}
