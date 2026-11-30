import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { CarCard } from './components/CarCard.tsx'
import { CarDialog } from './components/CarDialog.tsx'
import {
  SORT_LABELS,
  carTitle,
  garageReducer,
  garageStats,
  newId,
  plural,
  sampleCars,
  visibleCars,
  type Car,
  type SortKey,
  type StatusFilter,
} from './lib/garage.ts'
import { loadGarage, saveGarage } from './lib/storage.ts'
import { applyTheme, nextTheme, readTheme, type ThemeChoice } from './lib/theme.ts'

const THEME_LABEL: Record<ThemeChoice, string> = { system: 'Auto', light: 'Light', dark: 'Dark' }
const STATUS_LABEL: Record<StatusFilter, string> = { all: 'All', running: 'Running', parked: 'Parked' }

interface Removed {
  car: Car
  index: number
}

export function App() {
  const [state, dispatch] = useReducer(garageReducer, undefined, () => loadGarage())
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortKey>('added')
  const [dialog, setDialog] = useState<{ open: boolean; car: Car | null }>({ open: false, car: null })
  const [removed, setRemoved] = useState<Removed | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [theme, setTheme] = useState<ThemeChoice>(() => readTheme())
  const returnFocus = useRef<HTMLElement | null>(null)
  const listHeadingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    saveGarage(state)
  }, [state])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const announce = useCallback((text: string) => {
    // Clear first so repeating the same message is still announced.
    setAnnouncement('')
    window.setTimeout(() => setAnnouncement(text), 30)
  }, [])

  const cars = visibleCars(state.cars, query, status, sort)
  const stats = garageStats(state.cars)
  const filtersActive = query.trim() !== '' || status !== 'all'

  function openDialog(car: Car | null) {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setDialog({ open: true, car })
  }

  function closeDialog() {
    setDialog((d) => (d.open ? { open: false, car: d.car } : d))
    const target = returnFocus.current
    window.setTimeout(() => {
      if (target && target.isConnected) target.focus()
      else listHeadingRef.current?.focus()
    }, 0)
  }

  function save(value: Pick<Car, 'make' | 'model' | 'year' | 'paint' | 'nickname'>) {
    if (dialog.car) {
      dispatch({ type: 'update', id: dialog.car.id, changes: value })
      announce(`Saved ${carTitle(value)}.`)
    } else {
      dispatch({
        type: 'add',
        car: { ...value, id: newId(), isRunning: false, addedAt: Date.now(), startedAt: null },
      })
      announce(`${carTitle(value)} added to your garage.`)
      // Make sure the new car is visible.
      setQuery('')
      setStatus('all')
      setSort('added')
      returnFocus.current = null
    }
    closeDialog()
  }

  function toggle(car: Car) {
    if (car.isRunning) {
      dispatch({ type: 'stop', id: car.id })
      announce(`${carTitle(car)} parked.`)
    } else {
      dispatch({ type: 'start', id: car.id, at: Date.now() })
      announce(`${carTitle(car)} started. Vroom!`)
    }
  }

  function remove(car: Car) {
    const index = state.cars.findIndex((c) => c.id === car.id)
    dispatch({ type: 'remove', id: car.id })
    setRemoved({ car, index })
    announce(`${carTitle(car)} removed. Undo is available.`)
    listHeadingRef.current?.focus()
  }

  function undo() {
    if (!removed) return
    dispatch({ type: 'restore', car: removed.car, index: removed.index })
    announce(`${carTitle(removed.car)} is back in your garage.`)
    setRemoved(null)
    listHeadingRef.current?.focus()
  }

  function clearFilters() {
    setQuery('')
    setStatus('all')
  }

  const allRunning = stats.total > 0 && stats.running === stats.total

  return (
    <div className="app">
      <a className="skip-link" href="#garage">
        Skip to your garage
      </a>
      <header className="topbar">
        <div className="brand">
          <img src="/vroom.png" alt="" width="36" height="36" />
          <span className="brand-name">vroom</span>
        </div>
        <button
          type="button"
          className="btn btn-ghost theme-toggle"
          onClick={() => setTheme((t) => nextTheme(t))}
          aria-label={`Colour theme: ${THEME_LABEL[theme]}. Switch to ${THEME_LABEL[nextTheme(theme)]}`}
        >
          <span aria-hidden="true">{theme === 'dark' ? '☾' : theme === 'light' ? '☀' : '◐'}</span>
          <span className="theme-text" aria-hidden="true">
            {THEME_LABEL[theme]}
          </span>
        </button>
      </header>

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">Your digital garage</p>
            <h1 id="hero-title">Every car you love, one tap from ignition.</h1>
            <p className="lede">
              Add the cars you own, drive or dream about. Start them up, park them, and find any of them in a second.
              Everything stays in this browser, with no account needed.
            </p>
            <div className="hero-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={() => openDialog(null)}>
                <span aria-hidden="true">＋</span> Add a car
              </button>
              {stats.total > 0 ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-lg"
                  onClick={() => {
                    if (allRunning) {
                      dispatch({ type: 'stopAll' })
                      announce(`All ${plural(stats.total, 'car')} parked.`)
                    } else {
                      dispatch({ type: 'startAll', at: Date.now() })
                      announce(`All ${plural(stats.total, 'car')} running. Vroom!`)
                    }
                  }}
                >
                  {allRunning ? 'Park all' : 'Start all'}
                </button>
              ) : null}
            </div>
          </div>
          <dl className="stats" aria-label="Garage summary">
            <div className="stat">
              <dt>Cars</dt>
              <dd data-testid="stat-total">{stats.total}</dd>
            </div>
            <div className="stat stat-on">
              <dt>Running</dt>
              <dd data-testid="stat-running">{stats.running}</dd>
            </div>
            <div className="stat">
              <dt>Parked</dt>
              <dd data-testid="stat-parked">{stats.parked}</dd>
            </div>
            <div className="stat">
              <dt>Average age</dt>
              <dd>{stats.averageAge === null ? '–' : plural(stats.averageAge, 'yr', 'yrs')}</dd>
            </div>
          </dl>
        </section>

        <section className="garage" id="garage" aria-labelledby="garage-title">
          <div className="garage-head">
            <h2 id="garage-title" tabIndex={-1} ref={listHeadingRef}>
              Garage
            </h2>
            <p className="result-count" aria-live="polite">
              {filtersActive ? `${plural(cars.length, 'car')} of ${stats.total} shown` : plural(stats.total, 'car')}
            </p>
          </div>

          <div className="toolbar" role="search" aria-label="Filter cars">
            <div className="field search">
              <label htmlFor="search">Search</label>
              <input
                id="search"
                type="search"
                placeholder="Make, model, year, colour…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoComplete="off"
              />
            </div>
            <fieldset className="segmented">
              <legend>Status</legend>
              <div className="segments">
                {(Object.keys(STATUS_LABEL) as StatusFilter[]).map((s) => (
                  <label key={s} className="segment">
                    <input
                      type="radio"
                      name="status"
                      value={s}
                      checked={status === s}
                      onChange={() => setStatus(s)}
                    />
                    <span>{STATUS_LABEL[s]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="field sort">
              <label htmlFor="sort">Sort</label>
              <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
                  <option key={k} value={k}>
                    {SORT_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {removed ? (
            <div className="toast" role="group" aria-label="Car removed">
              <p>
                Removed <strong>{carTitle(removed.car)}</strong>.
              </p>
              <div className="toast-actions">
                <button type="button" className="btn btn-secondary" onClick={undo}>
                  Undo
                </button>
                <button type="button" className="btn btn-icon" aria-label="Dismiss" onClick={() => setRemoved(null)}>
                  <span aria-hidden="true">✕</span>
                </button>
              </div>
            </div>
          ) : null}

          {stats.total === 0 ? (
            <div className="empty">
              <h3>Your garage is empty</h3>
              <p>Add your first car, or bring back the two sample cars.</p>
              <div className="empty-actions">
                <button type="button" className="btn btn-primary" onClick={() => openDialog(null)}>
                  Add a car
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    dispatch({ type: 'reset', cars: sampleCars() })
                    setRemoved(null)
                    announce('Sample cars restored.')
                  }}
                >
                  Restore sample cars
                </button>
              </div>
            </div>
          ) : cars.length === 0 ? (
            <div className="empty">
              <h3>No cars match</h3>
              <p>Try a different search or status.</p>
              <div className="empty-actions">
                <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            </div>
          ) : (
            <ul className="grid" aria-labelledby="garage-title">
              {cars.map((car) => (
                <CarCard key={car.id} car={car} onToggle={toggle} onEdit={(c) => openDialog(c)} onRemove={remove} />
              ))}
            </ul>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>
          vroom by <a href="https://leowong.vercel.app">Leo Wong</a>. First built in 2023 with Redux, rebuilt in
          2026 with React 19 and TypeScript. <a href="https://github.com/leoelicos/vroom">Source on GitHub</a>.
        </p>
      </footer>

      <p className="sr-only" role="status" aria-live="polite" data-testid="announcer">
        {announcement}
      </p>

      {dialog.open ? <CarDialog car={dialog.car} onSave={save} onClose={closeDialog} /> : null}
    </div>
  )
}
