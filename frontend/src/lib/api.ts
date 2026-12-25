import { exampleFor, nutritionFor } from './plans'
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

async function requireGemini(signal?: AbortSignal) {
  const response = await fetch(API_URL + '/health', {
    signal: signal ?? AbortSignal.timeout(60000), cache: 'no-store'
  })
  if (!response.ok) throw new Error('FitAI is temporarily unavailable.')
  const health = await response.json()
  if (health.provider !== 'gemini' || !health.ai_configured) {
    throw new Error('Gemini is not configured on this server yet.')
  }
}

async function generate(form: MealForm | WorkoutForm) {
  const diet = 'allergies' in form
  const count = diet ? 7 : form.available_days
  const nutrition = diet ? nutritionFor(form) : undefined
  try {
    await requireGemini()
    const result = await apiRequest<{
      source: string; diet_plan?: string; workout_plan?: string; nutrition_profile?: Nutrition
    }>(diet ? '/api/diet' : '/api/workout', form)
    const plan = (diet ? result.diet_plan : result.workout_plan)?.trim()
    if (plan && plan.split('\n').filter(line => /^## Day \d+$/.test(line)).length === count) {
      return { plan, source: result.source, nutrition: result.nutrition_profile }
    }
  } catch {
    // Only offer labeled local samples where the request permits them.
  }
  const plan = exampleFor(form)
  if (!plan) throw new Error('No complete plan was available for these details. Please try again later.')
  return { plan, source: 'sample', nutrition }
}

export const api = {
  async chat(body: object, signal: AbortSignal, append: (text: string) => void) {
    await requireGemini(signal)
    const response = await fetch(API_URL + '/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, stream: true }), signal
    })
    if (!response.ok || !response.body) throw new Error('Chat unavailable')
    // Older backend revisions may finish serving a request during a rollout.
    if (response.headers.get('content-type')?.includes('application/json')) {
      const data = await response.json()
      if (!data.response?.trim()) throw new Error('No reply')
      append(data.response)
      return
    }
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ''
    try {
      while (true) {
        const { value, done } = await reader.read()
        if (done) throw new Error('Incomplete reply')
        buffer += value
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        for (const line of lines) {
          if (!line) continue
          const event = JSON.parse(line)
          if (event.error) throw new Error(event.error)
          if (event.text) append(event.text)
          if (event.done) return
        }
      }
    } finally {
      await reader.cancel().catch(() => {})
    }
  },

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
