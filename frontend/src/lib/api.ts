import { exampleFor, meals, nutritionFor, parseCoach, workouts } from './plans'
import type { MealForm, WorkoutForm, Nutrition } from './plans'

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').trim().replace(/\/+$/, '')

async function apiRequest<T>(endpoint: string, body: object): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 110000)
  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      signal: controller.signal,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!response.ok) {
      const err = await response.json().catch(() => ({}))
      if (Array.isArray(err.detail)) {
        const field = err.detail[0]?.loc?.at(-1) || 'input'
        throw new Error('Please check ' + String(field).replace(/_/g, ' ') + ' and try again.')
      }
      throw new Error(typeof err.detail === 'string' && (response.status < 500 || response.status === 503)
        ? err.detail : 'Could not complete this request. Please try again later.')
    }
    return await response.json()
  } catch (error) {
    if (controller.signal.aborted) throw new Error('The server took too long. Please try again.')
    if (error instanceof TypeError) throw new Error('Cannot reach FitAI. Check your connection and retry.')
    throw error
  } finally {
    window.clearTimeout(timer)
  }
}

async function generate(form: MealForm | WorkoutForm) {
  const diet = 'allergies' in form
  const count = diet ? 7 : form.available_days
  const fields = diet ? meals : workouts
  const nutrition = diet ? nutritionFor(form) : undefined
  try {
    const response = await fetch(API_URL + '/health', { signal: AbortSignal.timeout(45000) })
    if (!response.ok) throw Error()
    const health = await response.json()
    if (health.version && health.version !== '1.0.0') {
      const result = await apiRequest<{
        source: string; diet_plan?: string; workout_plan?: string; nutrition_profile?: Nutrition
      }>(diet ? '/api/diet' : '/api/workout', form)
      const plan = (diet ? result.diet_plan : result.workout_plan)?.trim()
      if (plan && plan.split('\n').filter(line => /^## Day \d+$/.test(line)).length === count) {
        return { plan, source: result.source, nutrition: result.nutrition_profile }
      }
    } else {
      // The original planner endpoints accept truncated model output. Use the same
      // backend's stateless chat API with a compact, checkable format until upgraded.
      const task = diet
        ? 'Create affordable varied meals near ' + nutrition?.target_calories + ' kcal/day with portions. Respect all restrictions and allergies.'
        : 'Create workouts with sets, reps or times, using only listed equipment. Include rest times and recovery as appropriate.'
      const message = [
        task, JSON.stringify(form),
        'Return exactly ' + count + ' lines, one per day, starting with day number 1.',
        'Use this pipe-separated format with all fields filled: Day number | ' + fields.join(' | '),
        'Use fewer than 32 words per line. No header, markdown or commentary. If unable to meet constraints, reply UNSUPPORTED.'
      ].join('\n')
      const answer = await apiRequest<{response: string}>('/api/chat', { message, history: [] })
      const plan = parseCoach(answer.response, count, fields)
      if (plan) return { plan, source: 'ai', nutrition }
    }
  } catch {
    // No personalized plan is shown when the server is unreachable.
  }
  const plan = exampleFor(form)
  if (!plan) throw new Error('No complete plan was available for these details. Please try again later.')
  return { plan, source: 'sample', nutrition }
}

export const api = {
  chat: (message: string, history: object[], userProfile?: object) =>
    apiRequest<{ response: string }>('/api/chat', { message, history, user_profile: userProfile }),

  generate,

  calculateBMI: (data: object) =>
    apiRequest<{
      bmi: number
      category: string
      color: string
      advice: string
      ideal_weight_range: { min: number; max: number }
      estimated_body_fat: number
    }>('/api/bmi', data),
}
