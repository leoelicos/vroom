import { sampleCars } from './garage.ts'
import { STORAGE_KEY, loadGarage, parseGarage, saveGarage } from './storage.ts'

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    data,
  }
}

describe('storage', () => {
  it('seeds the sample cars on first visit', () => {
    expect(loadGarage(memory()).cars.map((c) => c.make)).toEqual(['Honda', 'Tesla'])
  })

  it('round-trips a garage, including an empty one', () => {
    const store = memory()
    const cars = sampleCars(5)
    expect(saveGarage({ cars }, store)).toBe(true)
    expect(loadGarage(store)).toEqual({ cars })
    saveGarage({ cars: [] }, store)
    expect(loadGarage(store)).toEqual({ cars: [] })
  })

  it('falls back to samples for corrupt JSON or the wrong shape', () => {
    expect(parseGarage('{nope')).toBeNull()
    expect(parseGarage('42')).toBeNull()
    expect(parseGarage('{"cars":"x"}')).toBeNull()
    expect(loadGarage(memory({ [STORAGE_KEY]: '{nope' })).cars).toHaveLength(2)
  })

  it('drops invalid and duplicate cars but keeps good ones', () => {
    const [good] = sampleCars(1)
    const raw = JSON.stringify({ cars: [good, good, { ...good, id: 'x', paint: 'mauve' }, { id: 'y' }, null] })
    expect(parseGarage(raw)).toEqual({ cars: [good] })
  })

  it('reports failure when storage is full or blocked', () => {
    const broken = {
      setItem: () => {
        throw new Error('QuotaExceeded')
      },
    }
    expect(saveGarage({ cars: [] }, broken)).toBe(false)
  })
})
