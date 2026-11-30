import { paintOf, type PaintId } from '../lib/garage.ts'

interface Props {
  paint: PaintId
  running: boolean
}

/** Decorative side-view car. Wheels spin and exhaust puffs while running (off under reduced motion). */
export function CarArt({ paint, running }: Props) {
  const fill = paintOf(paint).hex
  return (
    <svg
      className={`car-art${running ? ' is-running' : ''}`}
      viewBox="0 0 160 72"
      aria-hidden="true"
      focusable="false"
    >
      <g className="exhaust">
        <circle cx="10" cy="52" r="4" />
        <circle cx="6" cy="46" r="3" />
        <circle cx="3" cy="40" r="2" />
      </g>
      <g className="body">
        <path
          d="M18 50 C18 40 24 36 34 35 L52 33 C60 22 70 16 86 16 L104 16 C116 16 124 24 132 33 L142 35 C150 37 154 42 154 50 L154 54 L18 54 Z"
          fill={fill}
          className="paint"
        />
        <path d="M58 33 C64 25 72 21 84 21 L92 21 L92 33 Z" className="glass" />
        <path d="M97 21 L104 21 C112 21 118 26 124 33 L97 33 Z" className="glass" />
        <rect x="146" y="40" width="7" height="4" rx="2" className="lamp" />
        <rect x="18" y="42" width="5" height="4" rx="2" className="tail" />
      </g>
      {[46, 124].map((cx) => (
        <g key={cx} className="wheel" style={{ transformOrigin: `${cx}px 54px` }}>
          <circle cx={cx} cy="54" r="12" className="tyre" />
          <circle cx={cx} cy="54" r="6" className="rim" />
          <path d={`M${cx - 6} 54 H${cx + 6} M${cx} 48 V60`} className="spoke" />
        </g>
      ))}
    </svg>
  )
}
