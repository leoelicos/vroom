import {
  FIRST_CAR_YEAR,
  carTitle,
  garageReducer,
  garageStats,
  isPaintId,
  maxYear,
  paintOf,
  plural,
  sampleCars,
  tidy,
  validateCar,
  visibleCars,
  type Car,
  type CarInput,
  type GarageState,
} from './garage.ts'

const NOW = new Date('2026-12-01T00:00:00Z')

function car(overrides: Partial<Car> = {}): Car {
  return {
    id: 'a',
    make: 'Honda',
    model: 'Civic',
    year: 2008,
    paint: 'red',
    nickname: '',
    isRunning: false,
    addedAt: 1,
    startedAt: null,
    ...overrides,
  }
}

const civic = car()
const tesla = car({ id: 'b', make: 'Tesla', model: 'Model Y', year: 2021, paint: 'white', addedAt: 2 })
const beetle = car({ id: 'c', make: 'Volkswagen', model: 'Beetle', year: 1967, paint: 'blue', nickname: 'Herbie', addedAt: 3, isRunning: true, startedAt: 5 })
const base: GarageState = { cars: [civic, tesla] }

describe('garageReducer', () => {
  it('adds a car to the end without mutating the old state', () => {
    const next = garageReducer(base, { type: 'add', car: beetle })
    expect(next.cars.map((c) => c.id)).toEqual(['a', 'b', 'c'])
    expect(base.cars).toHaveLength(2)
  })

  it('starts a parked car and records when', () => {
    const next = garageReducer(base, { type: 'start', id: 'b', at: 99 })
    expect(next.cars[1]).toMatchObject({ isRunning: true, startedAt: 99 })
    expect(next.cars[0]?.isRunning).toBe(false)
  })

  it('does not restart a running car (keeps the original start time)', () => {
    const next = garageReducer({ cars: [beetle] }, { type: 'start', id: 'c', at: 99 })
    expect(next.cars[0]?.startedAt).toBe(5)
  })

  it('stops a running car', () => {
    const next = garageReducer({ cars: [beetle] }, { type: 'stop', id: 'c' })
    expect(next.cars[0]?.isRunning).toBe(false)
  })

  it('ignores start/stop for unknown ids', () => {
    expect(garageReducer(base, { type: 'start', id: 'zzz', at: 1 }).cars).toEqual(base.cars)
    expect(garageReducer(base, { type: 'stop', id: 'zzz' }).cars).toEqual(base.cars)
  })

  it('starts and parks every car', () => {
    const started = garageReducer({ cars: [civic, beetle] }, { type: 'startAll', at: 7 })
    expect(started.cars.every((c) => c.isRunning)).toBe(true)
    expect(started.cars[1]?.startedAt).toBe(5)
    expect(started.cars[0]?.startedAt).toBe(7)
    const parked = garageReducer(started, { type: 'stopAll' })
    expect(parked.cars.some((c) => c.isRunning)).toBe(false)
  })

  it('updates only the editable fields of one car', () => {
    const next = garageReducer(base, {
      type: 'update',
      id: 'a',
      changes: { make: 'Honda', model: 'Jazz', year: 2010, paint: 'yellow', nickname: 'Zippy' },
    })
    expect(next.cars[0]).toMatchObject({ id: 'a', model: 'Jazz', year: 2010, paint: 'yellow', nickname: 'Zippy' })
    expect(next.cars[1]).toBe(tesla)
  })

  it('removes and restores a car at its old position', () => {
    const removed = garageReducer(base, { type: 'remove', id: 'a' })
    expect(removed.cars.map((c) => c.id)).toEqual(['b'])
    const restored = garageReducer(removed, { type: 'restore', car: civic, index: 0 })
    expect(restored.cars.map((c) => c.id)).toEqual(['a', 'b'])
  })

  it('restore clamps the index and never duplicates', () => {
    const clamped = garageReducer({ cars: [] }, { type: 'restore', car: civic, index: 9 })
    expect(clamped.cars).toEqual([civic])
    expect(garageReducer(base, { type: 'restore', car: civic, index: 1 })).toBe(base)
  })

  it('resets to a given list', () => {
    expect(garageReducer(base, { type: 'reset', cars: [] }).cars).toEqual([])
  })
})

describe('validateCar', () => {
  const good: CarInput = { make: '  Mazda ', model: 'MX-5   Miata', year: '1990', paint: 'red', nickname: '' }

  it('accepts and tidies valid input', () => {
    const r = validateCar(good, NOW)
    expect(r).toEqual({ ok: true, value: { make: 'Mazda', model: 'MX-5 Miata', year: 1990, paint: 'red', nickname: '' } })
  })

  it('requires make, model and year', () => {
    const r = validateCar({ make: ' ', model: '', year: '', paint: 'red', nickname: '' }, NOW)
    expect(r.ok ? [] : Object.keys(r.errors).toSorted()).toEqual(['make', 'model', 'year'])
  })

  it.each([
    ['abcd', 'Year must be 4 digits, for example 2019.'],
    ['199', 'Year must be 4 digits, for example 2019.'],
    ['1885', `Year must be between ${FIRST_CAR_YEAR} and 2027.`],
    ['2028', `Year must be between ${FIRST_CAR_YEAR} and 2027.`],
  ])('rejects year %s', (year, message) => {
    const r = validateCar({ ...good, year }, NOW)
    expect(r.ok ? null : r.errors.year).toBe(message)
  })

  it('accepts the boundary years', () => {
    expect(validateCar({ ...good, year: '1886' }, NOW).ok).toBe(true)
    expect(validateCar({ ...good, year: '2027' }, NOW).ok).toBe(true)
  })

  it('rejects unknown paints and over-long text', () => {
    const long = 'x'.repeat(41)
    const r = validateCar({ ...good, paint: 'chartreuse', make: long, model: long, nickname: long }, NOW)
    expect(r.ok ? [] : Object.keys(r.errors).toSorted()).toEqual(['make', 'model', 'nickname', 'paint'])
  })
})

describe('visibleCars', () => {
  const all = [civic, tesla, beetle]

  it('defaults to most recently added first', () => {
    expect(visibleCars(all, '', 'all', 'added').map((c) => c.id)).toEqual(['c', 'b', 'a'])
  })

  it('sorts by year both ways and by make', () => {
    expect(visibleCars(all, '', 'all', 'newest').map((c) => c.year)).toEqual([2021, 2008, 1967])
    expect(visibleCars(all, '', 'all', 'oldest').map((c) => c.year)).toEqual([1967, 2008, 2021])
    expect(visibleCars(all, '', 'all', 'make').map((c) => c.make)).toEqual(['Honda', 'Tesla', 'Volkswagen'])
  })

  it('filters by status', () => {
    expect(visibleCars(all, '', 'running', 'added').map((c) => c.id)).toEqual(['c'])
    expect(visibleCars(all, '', 'parked', 'added').map((c) => c.id)).toEqual(['b', 'a'])
  })

  it('searches make, model, year, nickname and paint, all terms must match', () => {
    expect(visibleCars(all, 'herbie', 'all', 'added').map((c) => c.id)).toEqual(['c'])
    expect(visibleCars(all, '  TESLA  model ', 'all', 'added').map((c) => c.id)).toEqual(['b'])
    expect(visibleCars(all, '2008', 'all', 'added').map((c) => c.id)).toEqual(['a'])
    expect(visibleCars(all, 'pearl', 'all', 'added').map((c) => c.id)).toEqual(['b'])
    expect(visibleCars(all, 'honda tesla', 'all', 'added')).toEqual([])
  })

  it('does not mutate the input', () => {
    const copy = [...all]
    visibleCars(all, '', 'all', 'make')
    expect(all).toEqual(copy)
  })
})

describe('helpers', () => {
  it('summarises the garage', () => {
    expect(garageStats([civic, tesla, beetle], NOW)).toEqual({ total: 3, running: 1, parked: 2, averageAge: 27 })
    expect(garageStats([], NOW)).toEqual({ total: 0, running: 0, parked: 0, averageAge: null })
  })

  it('formats titles and plurals', () => {
    expect(carTitle(civic)).toBe('2008 Honda Civic')
    expect(plural(1, 'car')).toBe('1 car')
    expect(plural(0, 'car')).toBe('0 cars')
    expect(plural(2, 'yr', 'yrs')).toBe('2 yrs')
  })

  it('knows the paint palette', () => {
    expect(isPaintId('red')).toBe(true)
    expect(isPaintId('mauve')).toBe(false)
    expect(paintOf('white').label).toBe('Pearl white')
  })

  it('tidies whitespace and computes the max year', () => {
    expect(tidy('  a \n  b ')).toBe('a b')
    expect(maxYear(NOW)).toBe(2027)
  })

  it('ships the two original sample cars, parked', () => {
    const cars = sampleCars(1000)
    expect(cars.map(carTitle)).toEqual(['2008 Honda Civic', '2021 Tesla Model Y'])
    expect(cars.every((c) => !c.isRunning)).toBe(true)
  })
})
