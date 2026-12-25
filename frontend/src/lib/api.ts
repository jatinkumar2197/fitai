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

export const api = {
  chat: (message: string, history: object[], userProfile?: object) =>
    apiRequest<{ response: string }>('/api/chat', { message, history, user_profile: userProfile }),

  generateWorkout: (data: object) =>
    apiRequest<{ workout_plan: string; source: string }>('/api/workout', data),

  generateDiet: (data: object) =>
    apiRequest<{ diet_plan: string; source: string; nutrition_profile: object }>('/api/diet', data),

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
