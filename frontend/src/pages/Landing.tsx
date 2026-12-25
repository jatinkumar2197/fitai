import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, ChevronRight, ChevronLeft } from 'lucide-react'
import './tour.css'

// Stops in the supplied 9.8 second scroll timeline mapped to its 6.16 second film.
const keys = [[0, 0], [4.3, 3.62], [6, 3.95], [7, 4.3], [7.6, 4.45], [8.6, 5.96], [9.8, 6.12]]
const stops = [0, 4.95, 7.05, 8.6, 9.8]
const cards = [
  { title: 'Train', to: '/workout', label: 'Build a workout', detail: 'Pick your goal, equipment and training days.' },
  { title: 'Fuel', to: '/diet', label: 'Plan my meals', detail: 'Create a week of meals around your preferences.' },
  { title: 'Track', to: '/progress', label: 'See progress', detail: 'Review your sessions and weight over time.' },
]
const ramp = (t: number, start: number, end: number) => Math.min(1,Math.max(0,(t-start)/(end-start)))
function filmTime(t: number) {
  for (let i=1; i<keys.length; i++) {
    const [a, from] = keys[i-1], [b, to] = keys[i]
    if (t <= b) return from + (to-from)*ramp(t,a,b)
  }
  return 6.12
}

export default function Landing() {
  const stage = useRef<HTMLDivElement>(null)
  const [chapter, setChapter] = useState(0)
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [failed, setFailed] = useState(false)

  function go(index: number) {
    const range = document.documentElement.scrollHeight - innerHeight
    const progress = still ? index/(stops.length-1) : stops[index]/9.8
    window.scrollTo({top: range * progress, behavior: still ? 'instant' : 'smooth'})
  }

  useLayoutEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setStill(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useLayoutEffect(() => {
    const el = stage.current!
    const film = el.querySelector('video')
    const [hero, brand, motto, wall, strength, plans, finish, coach, arrows] =
      el.querySelectorAll<HTMLElement>('[data-scene]')
    const tiles = plans.querySelectorAll<HTMLElement>('.tour-card')
    let frame = 0, desired = 0, target = 0, time = 0, last = 0
    // Let the browser finish a seek before requesting the most recent frame.
    function seek() {
      if (film && film.readyState >= 1 && !film.seeking && Math.abs(film.currentTime-desired) > .018)
        film.currentTime = desired
    }
    function show(node: HTMLElement, opacity: number, transform = '', blur = 0) {
      const visible = opacity > .01
      node.style.visibility = visible ? 'visible' : 'hidden'
      node.inert = opacity < .5
      node.style.opacity = String(opacity)
      node.style.transform = still ? '' : transform
      node.style.filter = !still && blur > .1 ? 'blur(' + blur + 'px)' : ''
    }
    function render(t: number) {
      desired = filmTime(t)
      seek()
      const section = still ? Math.round(t/9.8*(stops.length-1)) : t < 3.95 ? 0 : t < 6.15 ? 1 : t < 7.85 ? 2 : t < 9.08 ? 3 : 4
      setChapter(section)
      if (still) t = stops[section]
      const h = Math.pow(ramp(t,.25,1.2),3)
      show(hero, 1-ramp(t,.75,1.2), `translate(${-h*30}%,${h*45}%) scale(${1+h*.9})`, h*16)
      const flight = (node: HTMLElement, a: number, b: number, initial: number) => {
        const p = Math.pow(ramp(t,a,b),3)
        const s = initial/(1-p*.94)
        show(node, (a===0 ? 1 : ramp(t,a,a+.32))*(1-ramp(t,b-.26,b)),
          `translateY(${(1-s)*8}vh) scale(${s})`, Math.max(0,s-3))
      }
      flight(brand,0,1.65,1)
      flight(motto,1.45,3.48,.58)
      const turn = ramp(t,3.34,4.16), leave = ramp(t,5.95,6.28)
      show(wall,turn*(1-leave), `translateX(${(1-turn)*80-leave*90}%) perspective(900px) rotateY(-10deg)`, (1-turn+leave)*7)
      const focus = ramp(t,3.93,4.3)
      show(strength,focus*(1-leave),`translateX(${-leave*60}%) perspective(1000px) rotateY(12deg) scale(${.94+focus*.06})`,(1-focus+leave)*10)
      const enter = ramp(t,6.15,6.55), exit = ramp(t,7.48,7.92)
      show(plans,enter*(1-exit),`translateY(${5*(1-enter+exit)}%) scale(${1-exit*.4})`,(1-enter+exit)*8)
      if (enter > 0 && exit < 1) tiles.forEach((tile, i) => {
        const amount = ramp(t,6.15+i*.17,6.47+i*.17)
        tile.style.opacity = String(amount)
        tile.style.translate = '0 ' + (1-amount)*34 + 'px'
        tile.inert = amount < .5
      })
      const rise = ramp(t,7.8,8.15), slide = ramp(t,8.86,9.3)
      show(finish,rise*(1-slide),`scale(${1.25-.25*rise})`,(1-rise+slide)*10)
      show(coach,slide,'',(1-slide)*10)
      show(arrows,rise)
    }
    function tick(now: number) {
      const dt = Math.min(60,now-last)
      last = now
      time += (target-time)*(1-Math.exp(-dt/85))
      if (Math.abs(target-time) < .002 || still) time = target
      render(time)
      frame = time === target ? 0 : requestAnimationFrame(tick)
    }
    function read() {
      target = 9.8 * ramp(scrollY,0,Math.max(1,document.documentElement.scrollHeight-innerHeight))
      if (!frame) { last = performance.now()-16; frame = requestAnimationFrame(tick) }
    }
    read()
    time = target
    render(time)
    window.addEventListener('scroll',read,{passive:true})
    window.addEventListener('resize',read)
    film?.addEventListener('loadedmetadata',seek)
    film?.addEventListener('seeked',seek)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll',read)
      window.removeEventListener('resize',read)
      film?.removeEventListener('loadedmetadata',seek)
      film?.removeEventListener('seeked',seek)
    }
  }, [still,failed])

  return (
    <div className={'tour' + (still ? ' tour-still' : '')}>
      <div className="tour-stage" ref={stage}>
        {!still && !failed && <video src="/gym/tour.mp4" poster="/gym/floor.webp" muted playsInline
          preload="auto" aria-hidden="true" onError={() => setFailed(true)}/>}
        <div className="tour-shade"/>
        <div className="tour-hero" data-scene>
          <h1>Stronger<br/>starts<br/>here.</h1>
        </div>
        <div className="tour-sign" data-scene aria-hidden="true"><div>FitAI<small>Performance</small></div></div>
        <div className="tour-sign" data-scene>Earn<br/>every rep.</div>
        <div className="tour-wall" data-scene>Every<br/>rep.</div>
        <section className="tour-zone tour-glass" data-scene>
          <h2>Strength<br/>zone</h2>
          <p>Find exercises by muscle group and difficulty, with sets and reps.</p>
          <div className="tour-actions">
            <Link className="gym-pill" to="/exercises">Explore</Link>
            <Link className="gym-pill outline-pill" to="/chat">Ask AI Coach</Link>
          </div>
        </section>
        <section className="tour-plans" data-scene aria-label="Your fitness tools">
          {cards.map(({title,to,label,detail}) => <Link className="tour-glass tour-card" to={to} key={to}>
            <div className="tour-photo"/>
            <div><h2>{title}</h2><p>{detail}</p></div>
            <span className="gym-pill">{label}</span>
          </Link>)}
        </section>
        <section className="tour-over" data-scene>
          <h2>Outwork<br/>yesterday.</h2>
          <Link className="gym-pill outline-pill" to="/schedule">Plan my week</Link>
        </section>
        <section className="tour-over" data-scene>
          <p>Tell FitAI your goal and how much time you have.</p>
          <h2>Meet your coach</h2>
          <Link className="gym-pill" to="/chat">Start a chat</Link>
        </section>
        <div className="tour-arrows" data-scene>
          <button aria-label="Previous slide" onClick={() => go(chapter === 4 ? 3 : 4)}><ChevronLeft/></button>
          <button aria-label="Next slide" onClick={() => go(chapter === 4 ? 3 : 4)}><ChevronRight/></button>
          <div aria-hidden="true"><i className={chapter===3?'current':''}/><i className={chapter===4?'current':''}/></div>
        </div>
        <button className="tour-skip" aria-label={['Explore the gym','Fitness tools','Go to schedule slide','Meet your coach','Back to top'][chapter]} onClick={() => go((chapter+1)%stops.length)}>
          <span>{['Explore the gym','Fitness tools','Plan my week','Meet your coach','Back to top'][chapter]}</span>
          {chapter===4 ? <ArrowUp/> : <ArrowDown/>}
        </button>
      </div>
    </div>
  )
}
