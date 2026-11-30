import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  FIRST_CAR_YEAR,
  MAX_TEXT,
  PAINTS,
  POPULAR_MAKES,
  maxYear,
  validateCar,
  type Car,
  type CarInput,
  type FieldErrors,
} from '../lib/garage.ts'


interface Props {
  car: Car | null
  onSave: (value: Pick<Car, 'make' | 'model' | 'year' | 'paint' | 'nickname'>) => void
  onClose: () => void
}

const EMPTY: CarInput = { make: '', model: '', year: '', paint: 'blue', nickname: '' }
const FIELD_ORDER: (keyof CarInput)[] = ['make', 'model', 'year', 'paint', 'nickname']

function toInput(car: Car | null): CarInput {
  if (!car) return EMPTY
  return { make: car.make, model: car.model, year: String(car.year), paint: car.paint, nickname: car.nickname }
}

/** Mounted only while open; mounting opens it as a modal, unmounting closes it. */
export function CarDialog({ car, onSave, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const summaryRef = useRef<HTMLDivElement>(null)
  const uid = useId()
  const [values, setValues] = useState<CarInput>(() => toInput(car))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    // Start on the first field rather than the close button.
    dialog?.querySelector<HTMLInputElement>('input[name="make"]')?.focus()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  useEffect(() => {
    if (attempt > 0) summaryRef.current?.focus()
  }, [attempt])

  const id = (field: keyof CarInput) => `${uid}-${field}`
  const set = (field: keyof CarInput) => (value: string) => {
    setValues((v) => ({ ...v, [field]: value }))
    if (errors[field]) setErrors(({ [field]: _removed, ...rest }) => rest)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = validateCar(values)
    if (!result.ok) {
      setErrors(result.errors)
      setAttempt((n) => n + 1)
      return
    }
    onSave(result.value)
  }

  const errorList = FIELD_ORDER.filter((f) => errors[f])
  const editing = car !== null
  const titleId = `${uid}-title`

  const describedBy = (field: keyof CarInput, hint?: boolean) =>
    [hint ? `${id(field)}-hint` : '', errors[field] ? `${id(field)}-error` : ''].filter(Boolean).join(' ') || undefined

  return (
    <dialog ref={ref} className="dialog" aria-labelledby={titleId} onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <form noValidate onSubmit={submit} className="dialog-form">
        <header className="dialog-head">
          <h2 id={titleId}>{editing ? 'Edit car' : 'Add a car'}</h2>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close">
            <span aria-hidden="true">✕</span>
          </button>
        </header>

        {attempt > 0 && errorList.length > 0 ? (
          <div className="error-summary" role="alert" tabIndex={-1} ref={summaryRef} aria-labelledby={`${uid}-summary`}>
            <h3 id={`${uid}-summary`}>Check {errorList.length === 1 ? 'this field' : `these ${errorList.length} fields`}</h3>
            <ul>
              {errorList.map((f) => (
                <li key={f}>
                  <a
                    href={`#${id(f)}`}
                    onClick={(e) => {
                      e.preventDefault()
                      const target = f === 'paint' ? document.getElementById(`${id('paint')}-${values.paint}`) : document.getElementById(id(f))
                      ;(target ?? document.getElementById(id(f)))?.focus()
                    }}
                  >
                    {errors[f]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="field-row">
          <div className="field">
            <label htmlFor={id('make')}>Make</label>
            <input
              id={id('make')}
              name="make"
              list={`${uid}-makes`}
              autoComplete="off"
              maxLength={MAX_TEXT + 10}
              value={values.make}
              onChange={(e) => set('make')(e.target.value)}
              aria-invalid={errors.make ? true : undefined}
              aria-describedby={describedBy('make')}
              aria-required="true"
            />
            <datalist id={`${uid}-makes`}>
              {POPULAR_MAKES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </datalist>
            {errors.make ? (
              <p className="field-error" id={`${id('make')}-error`}>
                {errors.make}
              </p>
            ) : null}
          </div>
          <div className="field">
            <label htmlFor={id('model')}>Model</label>
            <input
              id={id('model')}
              name="model"
              autoComplete="off"
              maxLength={MAX_TEXT + 10}
              value={values.model}
              onChange={(e) => set('model')(e.target.value)}
              aria-invalid={errors.model ? true : undefined}
              aria-describedby={describedBy('model')}
              aria-required="true"
            />
            {errors.model ? (
              <p className="field-error" id={`${id('model')}-error`}>
                {errors.model}
              </p>
            ) : null}
          </div>
        </div>

        <div className="field field-year">
          <label htmlFor={id('year')}>Year</label>
          <p className="field-hint" id={`${id('year')}-hint`}>
            {FIRST_CAR_YEAR} to {maxYear()}
          </p>
          <input
            id={id('year')}
            name="year"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={values.year}
            onChange={(e) => set('year')(e.target.value)}
            aria-invalid={errors.year ? true : undefined}
            aria-describedby={describedBy('year', true)}
            aria-required="true"
          />
          {errors.year ? (
            <p className="field-error" id={`${id('year')}-error`}>
              {errors.year}
            </p>
          ) : null}
        </div>

        <fieldset className="field paints" aria-describedby={errors.paint ? `${id('paint')}-error` : undefined}>
          <legend>Paint</legend>
          <div className="paint-grid" id={id('paint')}>
            {PAINTS.map((p) => (
              <label key={p.id} className="paint-option">
                <input
                  type="radio"
                  name="paint"
                  id={`${id('paint')}-${p.id}`}
                  value={p.id}
                  checked={values.paint === p.id}
                  onChange={() => set('paint')(p.id)}
                />
                <span className="paint-chip" style={{ background: p.hex }} aria-hidden="true" />
                <span className="paint-name">{p.label}</span>
              </label>
            ))}
          </div>
          {errors.paint ? (
            <p className="field-error" id={`${id('paint')}-error`}>
              {errors.paint}
            </p>
          ) : null}
        </fieldset>

        <div className="field">
          <label htmlFor={id('nickname')}>
            Nickname <span className="optional">(optional)</span>
          </label>
          <input
            id={id('nickname')}
            name="nickname"
            autoComplete="off"
            maxLength={MAX_TEXT + 10}
            value={values.nickname}
            onChange={(e) => set('nickname')(e.target.value)}
            aria-invalid={errors.nickname ? true : undefined}
            aria-describedby={describedBy('nickname')}
          />
          {errors.nickname ? (
            <p className="field-error" id={`${id('nickname')}-error`}>
              {errors.nickname}
            </p>
          ) : null}
        </div>

        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {editing ? 'Save changes' : 'Add to garage'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
