import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowUpRight } from './icons'
import { answerTony, tonyPrompts } from './tony'
import type { TonyContext, TonyTurn } from './tony'
import './tony.css'

const questionLimit = 600
const turnLimit = 40
type ChatTurn = TonyTurn & { id: number }

type ChatProps<T extends string> = {
  context: TonyContext
  sections: readonly { label: T }[]
  navigate: (section: T) => void
}

export function TonyChat<T extends string>({ context, sections, navigate }: ChatProps<T>) {
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [draft, setDraft] = useState('')
  const nextId = useRef(0)
  const conversation = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (conversation.current) conversation.current.scrollTop = conversation.current.scrollHeight
  }, [turns])

  function ask(question: string, focusInput = true) {
    const text = question.trim().slice(0, questionLimit)
    if (!text) return
    const id = nextId.current
    nextId.current += 2
    setTurns((history) => [
      ...history.slice(-(turnLimit - 2)),
      { id, role: 'user', text },
      { id: id + 1, role: 'assistant', text: answerTony(text, context, history) },
    ])
    setDraft('')
    if (focusInput) input.current?.focus()
    else conversation.current?.focus({ preventScroll: true })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    ask(draft)
  }

  function clear() {
    setTurns([])
    setDraft('')
    input.current?.focus()
  }

  const lastAnswer = turns.at(-1)?.text ?? ''
  const shortcuts = sections.filter(({ label }) =>
    label !== 'Ask Tony' && new RegExp('\\b' + label + '\\b').test(lastAnswer)
  )

  return <section className="panel tony-chat" aria-label="Ask Tony">
    <div className="tony-toolbar">
      <div className="tony-identity"><span className="tony-avatar" aria-hidden="true">T</span><strong>Tony</strong></div>
      <button className="button quiet" type="button" disabled={!turns.length && !draft} onClick={clear}>Clear history</button>
    </div>
    <div className="tony-messages" ref={conversation} role="log" aria-label="Conversation with Tony" tabIndex={0}>
      <div className="tony-message" data-speaker="assistant">
        <span className="tony-speaker">Tony</span>
        <p>Hi! I can help with referral links, commissions, and your promotion tasks. What would you like to know?</p>
      </div>
      {turns.map((turn) => <div className="tony-message" data-speaker={turn.role} key={turn.id}>
        <span className="tony-speaker">{turn.role === 'user' ? 'You' : 'Tony'}</span>
        <p>{turn.text}</p>
      </div>)}
    </div>
    <div className="tony-footer">
      {shortcuts.length > 0 && <div className="tony-prompts" aria-label="Related pages">
        {shortcuts.map(({ label }) => <button key={label} className="button secondary" type="button"
          onClick={() => navigate(label)}>Open {label} <ArrowUpRight size={15} /></button>)}
      </div>}
      {!turns.length && <div className="tony-prompts" aria-label="Suggested questions">
        {tonyPrompts.map((prompt) => <button className="button secondary" type="button" key={prompt} onClick={() => ask(prompt, false)}>{prompt}</button>)}
      </div>}
      <form className="tony-compose" onSubmit={submit}>
        <label htmlFor="tony-question">{turns.length ? 'Ask a follow-up' : 'Your question'}</label>
        <textarea id="tony-question" ref={input} rows={2} maxLength={questionLimit}
          value={draft} placeholder="How do I share my referral link?"
          onChange={(event) => setDraft(event.target.value)} />
        <button className="button primary" type="submit" disabled={!draft.trim()}>Send <ArrowUpRight size={17} aria-hidden="true" /></button>
      </form>
    </div>
  </section>
}
