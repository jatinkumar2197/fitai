import { useRef, useState } from 'react'
import { Button, Card } from '@/components/ui'
import { getTodayString } from '@/lib/utils'
import type { ProgressEntry, WorkoutLog } from '@/types'

const validDate = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  getTodayString(new Date(s + 'T12:00:00')) === s
const validWeight = (v: ProgressEntry) =>
  validDate(v?.date) && Number.isFinite(v.weight) && v.weight >= 20 && v.weight <= 500
const validWorkout = (v: WorkoutLog) =>
  validDate(v?.date) && typeof v.id === 'string' && v.id.length > 0 && v.id.length < 100 &&
  typeof v.type === 'string' && v.type.length <= 200 &&
  Number.isInteger(v.duration) && v.duration > 0 && v.duration <= 1440

export default function ProgressTransfer({ entries, workouts, merge }: {
  entries: ProgressEntry[]
  workouts: WorkoutLog[]
  merge: (entries: ProgressEntry[], workouts: WorkoutLog[]) => void
}) {
  const file = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  function save() {
    const data = JSON.stringify({ format: 'fitai-progress-v1', entries, workouts })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
    link.download = 'fitai-progress-' + getTodayString() + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  async function load(selected: File) {
    try {
      if (selected.size > 2_000_000) throw Error()
      const data = JSON.parse(await selected.text())
      if (data.format !== 'fitai-progress-v1' ||
          !Array.isArray(data.entries) || !data.entries.every(validWeight) ||
          !Array.isArray(data.workouts) || !data.workouts.every(validWorkout)) throw Error()
      const weights = new Map(entries.map(e => [e.date, e]))
      const sessions = new Map(workouts.map(w => [w.id, w]))
      for (const {date, weight} of data.entries) {
        if (!weights.has(date)) weights.set(date, { date, weight })
      }
      for (const {id, date, type, duration} of data.workouts) {
        if (!sessions.has(id)) sessions.set(id, { id, date, type, duration, exercises: [], calories: 0 })
      }
      merge([...weights.values()].sort((a, b) => a.date.localeCompare(b.date)), [...sessions.values()])
      const addedWeights = weights.size - entries.length
      const addedWorkouts = sessions.size - workouts.length
      setMessage(`Added ${addedWeights} weigh-in${addedWeights === 1 ? '' : 's'} and ${addedWorkouts} workout${addedWorkouts === 1 ? '' : 's'}.`)
    } catch {
      setMessage('Select a valid FitAI progress file under 2 MB.')
    }
  }
  return (
    <Card className="mt-6 p-5 space-y-3">
      <h2 className="font-display font-semibold">Transfer progress</h2>
      <p className="text-sm text-muted-foreground">
        Progress stays in this browser. Export your weigh-ins and completed workouts, then import
        the file on another device. Existing records take priority. Keep the file private.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={save}>Export progress</Button>
        <Button variant="outline" onClick={() => file.current?.click()}>Import progress</Button>
        <input hidden ref={file} type="file" accept=".json" onChange={e => {
          const selected = e.target.files?.[0]
          if (selected) void load(selected)
          e.target.value = ''
        }} />
      </div>
      <p role="status" className="text-sm">{message}</p>
    </Card>
  )
}
