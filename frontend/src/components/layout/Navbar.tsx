import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import * as Dialog from '@radix-ui/react-dialog'
import {
  Dumbbell, Sparkles, Utensils, Calculator, Calendar, ChevronDown, ArrowUpRight,
  BarChart3, BookOpen, Droplets, CheckSquare, Sun, Moon, Menu, X, Search,
} from 'lucide-react'
import { useTheme } from '@/hooks/useLocalStorage'
import './navigation.css'

const groups = [
  { title: 'Training', items: [
    { path: '/workout', label: 'Workout planner', icon: Dumbbell },
    { path: '/exercises', label: 'Exercise library', icon: BookOpen },
    { path: '/schedule', label: 'Weekly schedule', icon: Calendar },
  ] },
  { title: 'Nutrition', items: [
    { path: '/diet', label: 'Diet planner', icon: Utensils },
    { path: '/water', label: 'Water tracker', icon: Droplets },
  ] },
  { title: 'Tracking', items: [
    { path: '/progress', label: 'Progress', icon: BarChart3 },
    { path: '/bmi', label: 'BMI calculator', icon: Calculator },
    { path: '/habits', label: 'Daily habits', icon: CheckSquare },
  ] },
]
const tools = [...groups.flatMap(g => g.items), { path: '/chat', label: 'AI Coach', icon: Sparkles }]

export default function Navbar() {
  const { theme, toggleTheme } = useTheme()
  const { pathname } = useLocation()
  const home = pathname === '/'
  const [open, setOpen] = useState('')
  const [query, setQuery] = useState('')
  const nav = useRef<HTMLElement>(null)
  const matches = tools.filter(t => (t.label + ' ' + t.path).toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!nav.current?.contains(e.target as Node)) setOpen('')
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape' && open) {
        nav.current?.querySelector<HTMLButtonElement>('button[aria-expanded=true]')?.focus()
        setOpen('')
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  useEffect(() => { setOpen('') }, [pathname])

  function links(items: typeof tools) {
    return items.map(({path, label, icon: Icon}) =>
      <NavLink key={path} to={path} onClick={() => setOpen('')}><Icon size={17}/>{label}<ArrowUpRight size={15}/></NavLink>)
  }
  return (
    <nav ref={nav} aria-label="Main" className={'gym-nav' + (home ? ' tour-nav' : '')}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen('') }}>
      <Link to="/" aria-label="FitAI home" className="gym-logo" onClick={() => window.scrollTo(0, 0)}>Fit<span>AI</span></Link>
      <div className="gym-links">
        <NavLink to="/" onClick={() => {setOpen(''); window.scrollTo(0, 0)}}>Home</NavLink>
        {groups.map(({title, items}) => <div key={title} className="gym-group">
          <button aria-expanded={open === title} className={items.some(i => i.path === pathname) ? 'active' : ''}
            onClick={() => setOpen(open === title ? '' : title)}>{title} <ChevronDown size={14}/></button>
          {open === title && <div className="gym-pop">{links(items)}</div>}
        </div>)}
      </div>
      <div className="gym-end">
        {!home && <button aria-label={'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode'} onClick={toggleTheme}>
          {theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}
        </button>}
        <Dialog.Root onOpenChange={() => {setQuery(''); setOpen('')}}>
          <Dialog.Trigger className="gym-search" aria-label="Search FitAI"><Search size={22}/></Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="gym-shade"/>
            <Dialog.Content className="gym-pop gym-finder" aria-describedby={undefined}>
              <Dialog.Title>Find a tool</Dialog.Title>
              <Dialog.Close aria-label="Close search"><X size={20}/></Dialog.Close>
              <input type="search" autoFocus aria-label="Search tools" placeholder="Search workouts, diet, progress…"
                value={query} onChange={e => setQuery(e.target.value)}/>
              {matches.map(({path, label, icon: Icon}) => <Dialog.Close asChild key={path}>
                <Link to={path}><Icon size={17}/>{label}<ArrowUpRight size={15}/></Link>
              </Dialog.Close>)}
              {!matches.length && <p>No tools found. Try “workout” or “coach”.</p>}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <Link className="gym-pill" to="/chat" onClick={() => setOpen('')}><Sparkles size={17}/> AI Coach</Link>
        <button className="gym-menu" aria-expanded={open === 'menu'} aria-label="Menu"
          onClick={() => setOpen(open === 'menu' ? '' : 'menu')}>{open === 'menu' ? <X/> : <Menu/>}</button>
      </div>
      {open === 'menu' && <div className="gym-pop gym-mobile">{links(tools.slice(0,-1))}</div>}
    </nav>
  )
}
