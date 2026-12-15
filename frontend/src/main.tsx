import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import type { Session } from '@supabase/supabase-js'
import { ArrowRight, LogOut, Settings } from './icons'
import { api, ApiError, auth, configurationMissing, errorText, preview } from './api'
import type { AgentProfile } from './hub-types'
import { sampleAgent } from './sample'
import { AgentDesk } from './agent-desk'
import { Brand } from './brand'
import './style.css'
import './smart-cedi.css'


const SmartAdmin = lazy(async () => ({ default: (await import('./smart-admin')).SmartAdmin }))

function Center({ children }: { children: React.ReactNode }) {
  return <main className="center hub-auth-layout">
    <aside className="hub-auth-aside" aria-label="About the Affiliate Hub">
      <Brand />
      <p className="hub-auth-intro">Share branded product links and track verified commissions.</p>
    </aside>
    <div className="hub-auth-main">
      <section className="panel center-card">{children}</section>
    </div>
  </main>
}

function Heading({ title, sub }: { title: string; sub: string }) {
  return <div><h1>{title}</h1><p className="subtitle">{sub}</p></div>
}

function AccountPage({ create, admin }: { create: boolean; admin: boolean }) {
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!auth) return
    const inputs = new FormData(event.currentTarget)
    const email = String(inputs.get('email'))
    const password = String(inputs.get('password'))
    setError(''); setNotice(''); setBusy(true)
    try {
      const result = create
        ? await auth.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + '/apply' } })
        : await auth.auth.signInWithPassword({ email, password })
      if (result.error) throw result.error
      if (create && !result.data.session) setNotice('Confirm your email, then sign in to submit an agent application.')
      if (result.data.session) location.assign(admin ? '/admin' : create ? '/apply' : '/')
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(false) }
  }
  return <Center>
    <Heading title={create ? 'Create your account' : admin ? 'Administrator sign-in' : 'Welcome to Smart Cedi'}
      sub={create ? 'Create an account to apply to become a Smart Cedi agent.' : 'Sign in to the Smart Cedi Affiliate Hub.'} />
    <form onSubmit={submit} className="form">
      <label>Email address<input type="email" name="email" autoComplete="email" required /></label>
      <label>Password<input type="password" name="password" minLength={create ? 8 : undefined} autoComplete={create ? 'new-password' : 'current-password'} required /></label>
      {notice && <p role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary" disabled={busy}>{busy ? 'Please wait…' : create ? 'Create account' : 'Sign in'}<ArrowRight size={17} /></button>
    </form>
    <a className="button quiet" href={create ? '/login' : '/signup'}>{create ? 'Back to sign in' : 'Create an account'}</a>
  </Center>
}

function SignOut({ session }: { session: Session | null }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function signOut() {
    if (!auth) return
    setBusy(true); setError('')
    try {
      const { error: failure } = await auth.auth.signOut({ scope: 'local' })
      if (failure) throw failure
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(false) }
  }
  return <Center>
    <Heading title={session ? 'Sign out of Smart Cedi' : 'You’re signed out'}
      sub={session ? 'End your session on this device.' : 'Sign in again to open your workspace.'} />
    <div className="form">
      {session ? <button className="button primary" onClick={() => void signOut()} disabled={busy}><LogOut size={17} />{busy ? 'Signing out…' : 'Sign out'}</button>
        : <a className="button primary" href="/login">Sign in <ArrowRight size={17} /></a>}
      {session && <a className="button quiet" href="/">Return to workspace</a>}
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  </Center>
}

function Application({ token, profile, onUpdate }: {
  token: string
  profile: AgentProfile | null
  onUpdate: () => void
}) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    setBusy(true); setError('')
    try {
      await api('/api/agent/application', token, { displayName: String(values.get('displayName')).trim() })
      onUpdate()
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(false) }
  }
  const info = {
    pending: ['Application under review', 'Smart Cedi will review your application before giving you access to affiliate links.'],
    rejected: ['Application not approved', 'Contact Smart Cedi if you have questions about this decision.'],
    suspended: ['Agent access suspended', 'Contact Smart Cedi for help reactivating your account.'],
    approved: ['Application approved', 'Open the affiliate workspace to get your branded links.'],
  } as const
  return <Center>
    {profile
      ? <><Heading title={info[profile.status][0]} sub={info[profile.status][1]} /><button className="button secondary hub-spaced" onClick={onUpdate}>Refresh status</button></>
      : <><Heading title="Apply to become an agent" sub="Submit your name so Smart Cedi can review your application." />
        <form className="form" onSubmit={apply}>
          <label>Display name<input name="displayName" autoComplete="name" maxLength={120} required /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit application'}<ArrowRight size={17} /></button>
        </form></>}
    <a className="button quiet" href="/logout">Sign out</a>
  </Center>
}

function AccountWorkspace({ session }: { session: Session }) {
  const [profile, setProfile] = useState<AgentProfile | null | undefined>(undefined)
  const [admin, setAdmin] = useState(false)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const token = session.access_token
  const refresh = useCallback(() => setRevision((value) => value + 1), [])
  useEffect(() => {
    const abort = new AbortController()
    const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(12000)])
    setError('')
    api<AgentProfile | null>('/api/agent/profile', token, undefined, signal)
      .then((result) => { if (!abort.signal.aborted) setProfile(result) })
      .catch((failure) => {
        if (abort.signal.aborted) return
        if (failure instanceof ApiError && failure.status === 404) setProfile(null)
        else setError(errorText(failure))
      })
    api<{ isAdmin: boolean }>('/api/admin/access', token, undefined, signal)
      .then((result) => { if (!abort.signal.aborted) setAdmin(result.isAdmin) })
      .catch(() => { if (!abort.signal.aborted) setAdmin(false) })
    return () => abort.abort()
  }, [token, revision])

  if (profile?.status === 'approved' && !error) return <AgentDesk profile={profile} token={token} admin={admin} onAccessChanged={refresh} />
  if (admin && !profile) return <Center>
    <Heading title="Smart Cedi administration" sub="Review applications, manage products, and reconcile Payhip commissions." />
    <a className="button primary" href="/admin"><Settings size={17} /> Open admin portal</a>
    <a className="button quiet" href="/logout">Sign out</a>
  </Center>
  if (error) return <Center><p className="error" role="alert">{error}</p><button className="button secondary" onClick={refresh}>Retry</button></Center>
  if (profile === undefined) return <Center><p role="status">Checking your account…</p></Center>
  return <Application token={token} profile={profile} onUpdate={refresh} />
}

function App() {
  const [session, setSession] = useState<Session | null | undefined>(auth ? undefined : null)
  useEffect(() => {
    if (!auth) return
    const { data } = auth.auth.onAuthStateChange((_event, current) => setSession(current))
    return () => data.subscription.unsubscribe()
  }, [])
  if (configurationMissing) return <Center><Heading title="Workspace unavailable" sub="Connect the Hub to its API and Supabase Auth to enable access." /></Center>
  const path = location.pathname.replace(/\/$/, '') || '/'
  if (preview) {
    if (path === '/') return <AgentDesk profile={sampleAgent} admin={false} />
    return <Center><Heading title="Smart Cedi preview" sub="The preview uses sample figures and links. Connect Supabase and the API for account and admin access." /><a href="/" className="button primary">Open preview <ArrowRight size={17} /></a></Center>
  }
  if (session === undefined) return <Center><p role="status">Loading workspace…</p></Center>
  if (path === '/logout') return <SignOut session={session} />
  if (!session) return <AccountPage key={path} create={path === '/signup'} admin={path === '/admin'} />
  if (path === '/admin') return <Suspense fallback={<Center><p role="status">Loading admin portal…</p></Center>}><SmartAdmin key={session.user.id} token={session.access_token} /></Suspense>
  return <AccountWorkspace key={session.user.id} session={session} />
}

createRoot(document.getElementById('root')!).render(<App />)



