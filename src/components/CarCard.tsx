import { carTitle, paintOf, type Car } from '../lib/garage.ts'
import { CarArt } from './CarArt.tsx'

interface Props {
  car: Car
  onToggle: (car: Car) => void
  onEdit: (car: Car) => void
  onRemove: (car: Car) => void
}

export function CarCard({ car, onToggle, onEdit, onRemove }: Props) {
  const title = carTitle(car)
  const headingId = `car-${car.id}-title`
  const paint = paintOf(car.paint)
  return (
    <li className={`card${car.isRunning ? ' is-running' : ''}`}>
      <article aria-labelledby={headingId}>
        <div className="card-art">
          <CarArt paint={car.paint} running={car.isRunning} />
          <span className={`pill ${car.isRunning ? 'pill-on' : 'pill-off'}`}>
            <span className="pill-dot" aria-hidden="true" />
            {car.isRunning ? 'Running' : 'Parked'}
          </span>
        </div>
        <div className="card-body">
          <h3 id={headingId} className="card-title">
            {title}
          </h3>
          {car.nickname ? <p className="card-nick">“{car.nickname}”</p> : null}
          <p className="card-meta">
            <span className="swatch" style={{ background: paint.hex }} aria-hidden="true" />
            {paint.label}
          </p>
        </div>
        <div className="card-actions">
          <button
            type="button"
            className={`btn btn-ignite ${car.isRunning ? 'btn-stop' : 'btn-start'}`}
            aria-label={`${car.isRunning ? 'Stop engine' : 'Start engine'}: ${title}`}
            onClick={() => onToggle(car)}
          >
            <span aria-hidden="true">{car.isRunning ? '■' : '▶'}</span>
            {car.isRunning ? 'Stop engine' : 'Start engine'}
          </button>
          <button type="button" className="btn btn-ghost" aria-label={`Edit ${title}`} onClick={() => onEdit(car)}>
            Edit
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-danger"
            aria-label={`Remove ${title}`}
            onClick={() => onRemove(car)}
          >
            Remove
          </button>
        </div>
      </article>
    </li>
  )
}
