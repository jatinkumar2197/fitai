export type Message = {
  id: string
  role: 'user' | 'assistant'
  content: string
  photo?: boolean
  stopped?: boolean
}
export type Conversation = { id: string; messages: Message[] }
export type Notebook = { active: string; chats: Conversation[] }
export const storageKey = 'fitai-coach-v2'

export function readChats(): Notebook {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null')
    if (saved && Array.isArray(saved.chats)) return saved
    const previous = JSON.parse(localStorage.getItem('fitai-chat') || '[]')
    if (Array.isArray(previous) && previous.length) {
      return { active: 'original', chats: [{id: 'original', messages: previous}] }
    }
  } catch { /* Storage may be unavailable in private browsing. */ }
  return { active: '', chats: [] }
}

export async function preparePhoto(file: File) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10000000)
    throw Error('Choose a JPG, PNG or WebP image under 10 MB.')
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const jpeg = canvas.toDataURL('image/jpeg', 0.82)
    if (jpeg.length > 2100000) throw Error('Choose a smaller photo.')
    return jpeg
  } finally { bitmap.close() }
}

type Dictation = {
  lang: string
  start(): void
  abort(): void
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onerror: (event: { error: string }) => void
  onend: () => void
}
type SpeechWindow = Window & { SpeechRecognition?: new () => Dictation; webkitSpeechRecognition?: new () => Dictation }
export const Speech = (window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition
