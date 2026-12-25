// Compatibility with FitAI 1.0 during a rolling or delayed backend deployment.
import sampleMeals from './sampleMeals.json'

type Body = { age: number; weight: number; height: number }
export type MealForm = Body & {
  gender: string; activity_level: string; diet_goal: string; dietary_restrictions: string; allergies: string
}
export type WorkoutForm = Body & {
  available_days: number; workout_duration: number; health_conditions: string; fitness_goal: string
}
export type Nutrition = { bmr: number; tdee: number; target_calories: number }

export function nutritionFor(form: MealForm): Nutrition {
  const { gender, weight, height, age, diet_goal } = form
  const bmr = gender === 'male'
    ? 88.362 + 13.397 * weight + 4.799 * height - 5.677 * age
    : 447.593 + 9.247 * weight + 3.098 * height - 4.330 * age
  const activity: Record<string, number> = {
    sedentary: 1.2, lightly_active: 1.375, moderately_active: 1.55, very_active: 1.725, extra_active: 1.9
  }
  const tdee = bmr * (activity[form.activity_level] ?? 1.375)
  const adjustment = diet_goal === 'weight_loss' ? -400 : diet_goal === 'muscle_gain' ? 300 : 0
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), target_calories: Math.round(tdee + adjustment) }
}

export const meals = ['Breakfast', 'Lunch', 'Dinner', 'Snack']
export const workouts = ['Warm-up', 'Exercises', 'Rest', 'Cool-down']

function formatDays(rows: string[][], fields: string[]) {
  return rows.map((row, i) => [
    '## Day ' + (i + 1), ...fields.map((key, j) => '- **' + key + '** — ' + row[j])
  ].join('\n')).join('\n\n')
}

export function parseCoach(text: string, count: number, fields: string[]) {
  const rows: string[][] = []
  for (const line of text.split('\n')) {
    const cells = line.replace(/[*`]/g, '').trim().replace(/^[-•]\s*/, '').replace(/^\||\|$/g, '')
      .split('|').map(c => c.trim())
    if (!/^(?:day\s*)?\d+[.:]?$/i.test(cells[0])) continue
    const day = Number(cells.shift()?.match(/\d+/)?.[0])
    if (day !== rows.length + 1 || cells.length !== fields.length ||
        cells.some(cell => !cell || /^(?:-|\.\.\.|n\/a|tbd|null)$/i.test(cell))) return ''
    rows.push(cells)
  }
  return rows.length === count ? formatDays(rows, fields) : ''
}

export function exampleFor(form: MealForm | WorkoutForm) {
  if (form.age < 18) return ''
  if ('allergies' in form) {
    if (form.allergies.trim() || !['', 'vegan', 'vegetarian'].includes(form.dietary_restrictions.trim().toLowerCase())) return ''
    return formatDays(sampleMeals, meals)
  }
  if (form.health_conditions.trim()) return ''
  const circuits = [
    '8 chair squats, 6 wall push-ups, 8 glute bridges',
    '5 shoulder rolls, 5 gentle trunk turns per side, 5 ankle circles per foot',
    '30 s marching, 30 s side steps, 30 s heel taps'
  ]
  const start = ['endurance', 'weight_loss'].includes(form.fitness_goal) ? 2 : form.fitness_goal === 'flexibility' ? 1 : 0
  const duration = Math.min(form.workout_duration - 6, 20)
  return formatDays(Array.from({length: form.available_days}, (_, i) => [
    '3 min easy walking',
    'Repeat at an easy pace for up to ' + duration + ' min including breaks. One round is ' +
      circuits[(i + start) % circuits.length] + '. Stop if uncomfortable.',
    '60 s between rounds or longer as needed', '3 min slow walking'
  ]), workouts)
}
