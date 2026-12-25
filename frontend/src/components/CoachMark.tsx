import { useId } from 'react'

// A pulse of overlapping waves around the coach's four-point star.
export function CoachMark({ wide = false }: { wide?: boolean }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className={wide ? 'coach-wave' : 'coach-mark'} aria-hidden="true" viewBox={wide ? '-250 -52 500 104' : '-32 -32 64 64'}>
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1="0" y2="0.75">
          <stop stopColor="#e39854"/><stop offset=".42" stopColor="#f1bf8d"/>
          <stop offset=".72" stopColor="#ffc9a7"/><stop offset="1" stopColor="#de8267"/>
        </linearGradient>
        <linearGradient id={id+'waves'}>
          <stop stopColor="#ffa25f" stopOpacity="0"/><stop offset=".23" stopColor="#e59857"/>
          <stop offset=".46" stopColor="#ffc284"/><stop offset=".7" stopColor="#ff9e76"/>
          <stop offset="1" stopColor="#ff8455" stopOpacity="0"/>
        </linearGradient>
      </defs>
      {wide && <g fill="none" stroke={'url(#'+id+'waves)'} strokeWidth=".8">
        {Array.from({length: 28}, (_, i) => {
          const t = i / 27
          return <path key={i} opacity={0.15 + t * 0.42}
            d={`M-250 0 C-180 ${68*t-40} -157 ${35-60*t} -120 0 S-75 ${-70+124*t} -20 0 M20 0 C80 ${-83+149*t} 79 ${45-79*t} 128 0 S195 ${50*t-27} 250 0`}/>
        })}
      </g>}
      <g fill={'url(#'+id+')'}>
        <path d="M0 -29Q4 -5 28 0Q4 4 0 29Q-4 4 -28 0Q-4 -4 0 -29"/>
        <path d="M21 -28Q22 -21 29 -20Q22 -19 21 -12Q20 -19 13 -20Q20 -21 21 -28"/>
      </g>
    </svg>
  )
}
