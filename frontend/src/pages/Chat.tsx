import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  ArrowUp, Check, ChevronDown, Copy, Dumbbell, Footprints, History, ImagePlus,
  Leaf, MessageSquare, Mic, PenLine, RefreshCw, SlidersHorizontal, Square,
  SquarePen, Trash2, Utensils, Volume2, X
} from 'lucide-react'
import { CoachMark } from '@/components/CoachMark'
import { api } from '@/lib/api'
import { preparePhoto, readChats, Speech, storageKey, type Message } from '@/lib/coach'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import type { UserProfile } from '@/types'
import './coach.css'

const ideas = [
  { label: 'Build a workout', icon: Dumbbell, text: 'Build me a 30-minute full-body workout I can do at home without equipment.' },
  { label: 'Plan my meals', icon: Utensils, text: 'Help me plan a day of high-protein meals on a student budget.' },
  { label: 'Start running', icon: Footprints, text: 'I’m new to running. What should my first week look like?' },
  { label: 'Improve recovery', icon: Leaf, text: 'How can I recover better between strength training sessions?' },
]

const Answer = memo(function Answer({ text }: { text: string }) {
  return <div className="coach-md"><ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml
    components={{img: () => null, a: ({children}) => <span>{children}</span>}}>{text}</ReactMarkdown></div>
})

export default function ChatPage() {
  const [book, setBook] = useState(readChats)
  const [profile] = useLocalStorage<Partial<UserProfile> | null>('fitai-profile', null)
  const [style, setStyle] = useLocalStorage('fitai-reply-style', 'balanced')
  const [historyOpen, showHistory] = useState(false)
  const [draft, setDraft] = useState('')
  const [photo, setPhoto] = useState('')
  const [preparing, setPreparing] = useState(false)
  const [reply, setReply] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [storageError, setStorageError] = useState(false)
  const [copied, setCopied] = useState('')
  const [speaking, setSpeaking] = useState('')
  const [listening, setListening] = useState(false)
  const audio = useRef<InstanceType<NonNullable<typeof Speech>> | null>(null)
  const request = useRef<AbortController | null>(null)
  const pick = useRef<HTMLInputElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const feed = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const upload = useRef(0)
  const images = useRef(new Map<string, string>())
  const active = book.chats.find(chat => chat.id === book.active)
  const messages = active?.messages || []
  const busy = reply !== null
  const home = !messages.length && !busy
  const last = messages.at(-1)
  const visibleMessages = busy && last?.role === 'assistant' ? messages.slice(0, -1) : messages
  const previousQuestion = last?.role === 'assistant' ? messages.at(-2) : last
  const canRetry = previousQuestion?.role === 'user' &&
    (!previousQuestion.photo || images.current.has(previousQuestion.id))

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(book))
      localStorage.removeItem('fitai-chat')
      setStorageError(false)
    } catch { setStorageError(true) }
  }, [book])

  useLayoutEffect(() => {
    if (input.current) {
      input.current.style.height = 'auto'
      input.current.style.height = Math.min(144, input.current.scrollHeight) + 'px'
    }
  }, [draft, home])

  useLayoutEffect(() => {
    if (follow.current && feed.current) feed.current.scrollTop = feed.current.scrollHeight
  }, [book, reply, notice])

  function cancelAudio() {
    const mic = audio.current
    audio.current = null
    mic?.abort()
    setListening(false)
    window.speechSynthesis?.cancel()
    setSpeaking('')
  }

  useEffect(() => () => {
    request.current?.abort()
    audio.current?.abort()
    window.speechSynthesis?.cancel()
    upload.current++
  }, [])

  function stop() {
    if (reply?.trim() && active && last?.role === 'user') {
      const partial: Message = {id: crypto.randomUUID(), role: 'assistant', content: reply, stopped: true}
      setBook(prev => ({...prev, chats: prev.chats.map(c =>
        c.id === active.id ? {...c, messages: [...c.messages, partial]} : c)}))
    }
    const controller = request.current
    request.current = null
    controller?.abort()
    setReply(null)
    setNotice('Reply stopped.')
  }

  function openChat(id = '') {
    stop()
    cancelAudio()
    upload.current++
    setPreparing(false)
    setDraft('')
    setPhoto('')
    setNotice('')
    setBook(prev => ({ ...prev, active: id }))
    showHistory(false)
    follow.current = true
  }

  function removeChat(id: string) {
    if (!window.confirm('Delete this conversation from this browser?')) return
    if (id === book.active) openChat()
    book.chats.find(c => c.id === id)?.messages.forEach(m => images.current.delete(m.id))
    setBook(prev => ({ ...prev, chats: prev.chats.filter(c => c.id !== id) }))
  }

  function choose(text: string) {
    setNotice('')
    setDraft(text)
    requestAnimationFrame(() => {
      input.current?.focus()
      input.current?.setSelectionRange(text.length, text.length)
    })
  }

  async function attach(file: File) {
    const ticket = ++upload.current
    setPreparing(true)
    setNotice('')
    try {
      const data = await preparePhoto(file)
      if (ticket === upload.current) setPhoto(data)
    } catch (error) {
      if (ticket === upload.current) setNotice(error instanceof Error && error.name === 'Error'
        ? error.message : 'Cannot open this image. Choose another photo.')
    } finally {
      if (ticket === upload.current) setPreparing(false)
    }
  }

  function dictate() {
    if (!Speech) return
    if (listening) { cancelAudio(); return }
    cancelAudio()
    const mic = new Speech()
    audio.current = mic
    mic.lang = navigator.language
    mic.onresult = e => {
      if (audio.current === mic) choose((draft + ' ' + e.results[0][0].transcript).trim().slice(0, 3000))
    }
    mic.onerror = e => {
      if (audio.current === mic && e.error !== 'aborted') setNotice('Voice input failed. Check microphone access or type your question.')
    }
    mic.onend = () => { if (audio.current === mic) setListening(false) }
    try { mic.start(); setListening(true); setNotice('') }
    catch { setNotice('Voice input isn’t available in this browser.') }
  }

  function speak(msg: Message) {
    cancelAudio()
    if (speaking === msg.id) return
    const utterance = new SpeechSynthesisUtterance(msg.content.replace(/[*#`|]/g, ''))
    utterance.onend = utterance.onerror = () => setSpeaking(id => id === msg.id ? '' : id)
    setSpeaking(msg.id)
    window.speechSynthesis.speak(utterance)
  }

  async function copy(msg: Message) {
    try {
      await navigator.clipboard.writeText(msg.content)
      setCopied(msg.id)
      window.setTimeout(() => setCopied(''), 1800)
    } catch { setNotice('Clipboard access is unavailable. Select the text to copy it.') }
  }

  async function send(retry = false) {
    if (request.current || preparing || listening || (retry && !canRetry)) return
    const text = retry ? previousQuestion!.content : draft.trim() || (photo ? 'What can you tell me about this photo?' : '')
    if (!text) return
    const question: Message = retry ? previousQuestion! : {
      id: crypto.randomUUID(), role: 'user', content: text, photo: !!photo
    }
    const image = retry ? images.current.get(question.id) : photo
    const prior = retry ? messages.slice(0, messages.indexOf(question)) : messages
    const id = active?.id || crypto.randomUUID()
    const pending = [...prior, question]
    const save = (list: Message[]) => setBook(prev => ({
      active: id, chats: [{ id, messages: list }, ...prev.chats.filter(c => c.id !== id)]
    }))
    if (!retry) {
      if (image) images.current.set(question.id, image)
      setPhoto('')
      setDraft('')
      save(pending)
    }
    const controller = new AbortController()
    request.current = controller
    cancelAudio()
    follow.current = true
    setNotice('')
    setReply('')
    if (!retry && window.matchMedia('(pointer: fine)').matches)
      requestAnimationFrame(() => input.current?.focus())
    const timer = window.setTimeout(() => controller.abort(), 115000)
    let content = ''
    try {
      await api.chat({
        message: text, style, image: image || undefined, user_profile: profile || undefined,
        history: prior.slice(-20).map(m => ({role: m.role, content: m.content.slice(0, 12000)}))
      }, controller.signal, chunk => {
        if (controller !== request.current) return
        content += chunk
        setReply(content)
      })
      if (controller === request.current && content.trim()) {
        save([...pending, {id: crypto.randomUUID(), role: 'assistant', content}])
      }
    } catch (error) {
      if (controller === request.current) setNotice(error instanceof Error && error.message.startsWith('Gemini is not configured')
        ? error.message : 'The reply was interrupted. Try again or rephrase your question.')
    } finally {
      window.clearTimeout(timer)
      if (request.current === controller) {
        request.current = null
        setReply(null)
      }
    }
  }

  const composer = (
    <div className="coach-input-wrap">
      {!notice && !busy && last?.role === 'user' && <div className="coach-feedback">
        {canRetry ? <button onClick={() => send(true)}>Retry last message</button> : 'Attach the photo again to retry this question.'}
      </div>}
      {notice && <div className="coach-feedback" role="status">{notice}
        {canRetry && !busy && <button onClick={() => send(true)}>Try again</button>}
        <button aria-label="Dismiss" onClick={() => setNotice('')}><X size={15}/></button>
      </div>}
      <div className="coach-box">
        {photo && <div className="coach-preview">
          <img src={photo} alt="Attachment preview"/>
          <span>Sent to Gemini with this message. Photos aren’t saved in chat history.</span>
          <button aria-label="Remove photo" onClick={() => setPhoto('')}><X size={17}/></button>
        </div>}
        <textarea ref={input} rows={1} value={draft} aria-label="Message FitAI" maxLength={3000}
          placeholder={listening ? 'Listening…' : home ? 'Ask FitAI anything about fitness…' : 'Ask a follow-up…'}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              void send()
            }
          }}/>
        <div className="coach-tools">
          <input hidden type="file" accept="image/jpeg,image/png,image/webp" ref={pick}
            onChange={e => { const file = e.target.files?.[0]; if (file) void attach(file); e.target.value = '' }}/>
          <button className="coach-icon" title="Attach photo" aria-label="Attach photo" disabled={preparing}
            onClick={() => pick.current?.click()}><ImagePlus size={20}/></button>
          <label className="coach-style">
            <SlidersHorizontal size={15}/><span>{style}</span><ChevronDown size={14}/>
            <select aria-label="Response length" value={style} onChange={e => setStyle(e.target.value)}>
              <option value="quick">Quick</option><option value="balanced">Balanced</option><option value="detailed">Detailed</option>
            </select>
          </label>
          <div className="coach-space"/>
          {draft.length >= 2700 && <small>{3000 - draft.length}</small>}
          {Speech && <button className="coach-icon" aria-label={listening ? 'Stop dictation' : 'Dictate message'}
            aria-pressed={listening} title="Voice input" onClick={dictate}><Mic size={21}/></button>}
          {busy ? <button aria-label="Stop generating" className="coach-send" onClick={stop}><Square fill="currentColor" size={15}/></button>
            : <button aria-label="Send message" className="coach-send" disabled={(!draft.trim() && !photo) || preparing || listening}
              onClick={() => send()}><ArrowUp size={22}/></button>}
        </div>
      </div>
    </div>
  )

  return (
    <section className={'coach ' + (home ? 'coach-home' : 'coach-active')}>
      <header className="coach-bar">
        <Dialog.Root open={historyOpen} onOpenChange={showHistory}>
          <Dialog.Trigger className="coach-icon" aria-label="Chat history" title="Chat history"><History size={21}/></Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="coach-overlay"/>
            <Dialog.Content className="coach-drawer">
              <div className="coach-row">
                <Dialog.Title>Chat history</Dialog.Title>
                <Dialog.Close className="coach-icon" aria-label="Close history"><X size={19}/></Dialog.Close>
              </div>
              <Dialog.Description>Saved in this browser</Dialog.Description>
              <button className="coach-new" onClick={() => openChat()}><SquarePen size={16}/>New chat</button>
              {!book.chats.length && <p>Your conversations will appear here.</p>}
              {book.chats.map(c => <div className="coach-session" key={c.id} data-active={c.id === active?.id}>
                <button onClick={() => openChat(c.id)}><MessageSquare size={16}/><span>{c.messages[0]?.content || 'Conversation'}</span></button>
                <button className="coach-icon" title="Delete chat" aria-label="Delete chat" onClick={() => removeChat(c.id)}><Trash2 size={16}/></button>
              </div>)}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <h1>AI Fitness Coach</h1>
        <div className="coach-space"/>
        <button className="coach-new" onClick={() => openChat()}><SquarePen size={16}/>New chat</button>
      </header>
      {storageError && <p role="alert">Browser storage is full or disabled. Your chat may not be saved.</p>}
      {home ? <div className="coach-center">
        <div className="coach-start">
          <CoachMark wide/>
          <h2>What’s your <span>goal today?</span></h2>
          {composer}
          <div className="coach-ideas">
            {ideas.map(({label, icon: Icon, text}) =>
              <button key={label} onClick={() => choose(text)}><Icon size={17}/>{label}</button>)}
          </div>
        </div>
      </div> : <>
        <div className="coach-feed" ref={feed}
          onScroll={e => { const el = e.currentTarget; follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80 }}>
          <div className="coach-thread" role="log" aria-label="Conversation">
            {visibleMessages.map((m, i) => m.role === 'user'
              ? <div key={m.id} className="coach-user">
                  {m.photo && (images.current.has(m.id) ? <img src={images.current.get(m.id)} alt="Sent photo"/> : <small>Photo not saved</small>)}
                  {m.content}
                  {!busy && m === previousQuestion && <button className="coach-icon" title="Use prompt again" aria-label="Use prompt again"
                    onClick={() => choose(m.content)}><PenLine size={14}/></button>}
                </div>
              : <article key={m.id} className="coach-answer">
                  <CoachMark/>
                  <Answer text={m.content}/>
                  <div className="coach-actions">
                    {m.stopped && <small>Stopped</small>}
                    <button title="Copy reply" aria-label="Copy reply" onClick={() => copy(m)}>{copied === m.id ? <Check size={16}/> : <Copy size={16}/>}</button>
                    {'speechSynthesis' in window && <button title="Read aloud" aria-label={speaking === m.id ? 'Stop reading' : 'Read aloud'}
                      onClick={() => speak(m)}>{speaking === m.id ? <Square size={15}/> : <Volume2 size={17}/>}</button>}
                    {!busy && i === messages.length - 1 && canRetry &&
                      <button title="Regenerate" aria-label="Regenerate" onClick={() => send(true)}><RefreshCw size={16}/></button>}
                  </div>
                </article>)}
            {busy && <article className="coach-answer is-streaming" aria-busy="true">
              <CoachMark/>
              {reply ? <Answer text={reply}/>
                : <span role="status">Thinking…</span>}
            </article>}
          </div>
        </div>
        {composer}
      </>}
      <footer>Powered by Gemini <span>·</span> FitAI can make mistakes. Check important advice.</footer>
    </section>
  )
}
