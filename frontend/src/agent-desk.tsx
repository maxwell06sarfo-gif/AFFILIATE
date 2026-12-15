import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Activity, ArrowUpRight, Box, Check, CircleDollarSign, Copy, LayoutDashboard, Link2, LogOut, MousePointer2, Plus, RefreshCw, Settings, ShoppingBag, Wallet } from './icons'
import { api, ApiError, date, errorText, money, preview } from './api'
import { Brand } from './brand'
import type { AgentProfile, HubCommission, HubDashboard, HubProduct, HubResource, ResourceKind } from './hub-types'
import { sampleCommissions, sampleDashboard, sampleProducts } from './sample'

const sections = [
  { label: 'Today', icon: LayoutDashboard }, { label: 'Products', icon: Box },
  { label: 'Product Studio', icon: ShoppingBag }, { label: 'Plan', icon: Check },
  { label: 'Messages', icon: Link2 }, { label: 'Follow-ups', icon: RefreshCw },
  { label: 'Performance', icon: Activity }, { label: 'Commission', icon: Wallet },
  { label: 'Ask Tony', icon: Settings },
] as const
type Section = typeof sections[number]['label']

export function AgentDesk({ profile, token, admin, onAccessChanged }: {
  profile: AgentProfile
  token?: string
  admin: boolean
  onAccessChanged?: () => void
}) {
  const [section, setSection] = useState<Section>('Today')
  const [dashboard, setDashboard] = useState<HubDashboard | null>(preview ? sampleDashboard : null)
  const [products, setProducts] = useState<HubProduct[]>(preview ? sampleProducts : [])
  const [commissions, setCommissions] = useState<HubCommission[]>(preview ? sampleCommissions : [])
  const [loading, setLoading] = useState(!preview)
  const [errors, setErrors] = useState('')
  const [saved, setSaved] = useState('')
  const [revision, setRevision] = useState(0)
  const [query, setQuery] = useState('')
  const [nextOffset, setNextOffset] = useState<number | null>(null)
  const [loadingPage, setLoadingPage] = useState(false)
  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
    setLoading(true); setErrors('')
    Promise.allSettled([
      api<HubDashboard>('/api/dashboard', token, undefined, signal),
      api<HubProduct[]>('/api/programs', token, undefined, signal),
      api<HubCommission[]>('/api/agent/commissions', token, undefined, signal),
    ]).then(([summary, catalog, rows]) => {
      if (controller.signal.aborted) return
      if (summary.status === 'fulfilled') setDashboard(summary.value)
      if (catalog.status === 'fulfilled') {
        setProducts(catalog.value)
        setNextOffset(catalog.value.length === 200 ? 200 : null)
      }
      if (rows.status === 'fulfilled') setCommissions(rows.value)
      const rejected = [summary, catalog, rows].find((result) => result.status === 'rejected')
      if (rejected?.status === 'rejected') {
        setErrors(errorText(rejected.reason))
        if (rejected.reason instanceof ApiError && rejected.reason.status === 403) {
          setDashboard(null); setProducts([]); setCommissions([])
          onAccessChanged?.()
        }
      }
      setLoading(false)
    })
    return () => controller.abort()
  }, [token, revision, onAccessChanged])

  async function loadMoreProducts() {
    if (!token || nextOffset === null || loadingPage) return
    setLoadingPage(true)
    setErrors('')
    try {
      const page = await api<HubProduct[]>('/api/programs?offset=' + nextOffset, token)
      setProducts((previous) => {
        const known = new Set(previous.map((item) => item.id))
        return [...previous, ...page.filter((item) => !known.has(item.id))]
      })
      setNextOffset(page.length === 200 ? nextOffset + 200 : null)
    } catch (error) {
      setErrors(errorText(error))
    } finally {
      setLoadingPage(false)
    }
  }

  function productLink(product: HubProduct) {
    return dashboard && product.slug ? dashboard.generalLink.replace(/\/$/, '') + '/' + encodeURIComponent(product.slug) : ''
  }

  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setSaved(label) }
    catch { setErrors('Clipboard access is unavailable. Select the text and copy it manually.') }
  }
  function go(next: Section) {
    setSection(next); setSaved('')
  }

  const labels: Record<Section, string> = {
    Today: 'Your links and latest affiliate results.',
    Products: 'Choose a Smart Cedi product to promote and copy its branded link.',
    'Product Studio': 'Draft a promotion and submit it for Smart Cedi review.',
    Plan: 'Organise the promotion tasks you plan to complete.',
    Messages: 'Send a message to the Smart Cedi administrator.',
    'Follow-ups': 'Keep track of your own follow-up tasks.',
    Performance: 'Track referral traffic alongside Payhip-confirmed sales.',
    Commission: 'Review commissions reconciled against Payhip records.',
    'Ask Tony': 'Find answers about links, commissions, and promoting responsibly.',
  }
  const filtered = products.filter((product) => (product.name + ' ' + product.description).toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="shell hub-shell">
    <aside className="sidebar hub-sidebar"><Brand />
      <nav aria-label="Agent workspace">{sections.map(({ label, icon: Icon }) => <button key={label} onClick={() => go(label)} aria-current={section === label ? 'page' : undefined}><Icon size={18} />{label}</button>)}
        {admin && <a className="admin-nav" href="/admin"><Settings size={18} />Admin portal</a>}
      </nav>
      <div className="sidebar-foot"><span className="avatar">{profile.displayName[0]?.toUpperCase()}</span><div><strong>{profile.displayName}</strong><small>{profile.agentCode ?? 'Smart Cedi agent'}</small></div>
        {!preview && <a className="icon-button" href="/logout" aria-label="Sign out"><LogOut size={17} /></a>}
      </div>
    </aside>
    <main className="desk">
      <header className="desk-top"><p>Agent workspace <span>/</span> {section}</p>
        {preview ? <span className="preview-pill"><span /> Sample data</span> : <button className="icon-button" aria-label="Refresh results" disabled={loading} onClick={() => setRevision((value) => value + 1)}><RefreshCw size={18} /></button>}
      </header>
      <div className="desk-body">
        <div className="page-head"><div><h1>{section === 'Today' ? 'Today' : section}</h1><p className="subtitle">{labels[section]}</p></div></div>
        {errors && <div className="alert" role="alert">{errors}<button className="button quiet" onClick={() => setRevision((value) => value + 1)}>Retry</button></div>}
        {saved && <div className="notice" role="status"><Check size={17} />{saved}</div>}
        {loading && !dashboard && <p className="panel empty" role="status">Loading your workspace…</p>}
        {section === 'Today' && dashboard && <>
          <Metrics dashboard={dashboard} />
          <section className="panel hub-feature">
            <div><p className="hub-accent">Your Smart Cedi referral</p><h2>Share your general link</h2><p>Send students to the Smart Cedi homepage. Use a product link when you’re recommending a specific resource.</p>
              <ShareLink url={dashboard.generalLink} sample={preview} onCopy={copy} />
            </div>
            <button className="button secondary" onClick={() => go('Products')}>Browse products <ArrowUpRight size={17} /></button>
          </section>
          <section className="panel panel-pad"><h2>Recent commissions</h2><CommissionRows rows={commissions.slice(0, 4)} /><button className="button quiet" onClick={() => go('Commission')}>See commissions <ArrowUpRight size={16} /></button></section>
        </>}
        {section === 'Products' && <><label className="hub-search">Search products<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name" /></label>
          <div className="programs">{!loading && filtered.length === 0 && <p className="panel empty">No products match this search.</p>}
            {filtered.map((product) => <article className="panel program" key={product.id}>
              {product.photoUrl ? <img className="program-photo" src={product.photoUrl} alt={product.name} loading="lazy" /> : <span className="stat-icon"><Box size={20} /></span>}
              <h2>{product.name}</h2><p>{product.description}</p>
              {product.priceMinor != null && <strong>{money(product.priceMinor, product.currency ?? 'GHS')}</strong>}
              {productLink(product) && <ShareLink url={productLink(product)} sample={preview} onCopy={copy} />}
              {!preview && product.hasPayhipMapping === false && (
                <p className="hub-mapping-status">Payhip attribution is awaiting setup for this product.</p>
              )}
            </article>)}
          </div>
          {nextOffset !== null && <button className="button secondary hub-spaced" disabled={loading || loadingPage} onClick={() => void loadMoreProducts()}>{loadingPage ? 'Loading…' : 'Load more products'}</button>}
        </>}
        {section === 'Performance' && dashboard && <><Metrics dashboard={dashboard} /><section className="panel panel-pad">
          <h2>Clicks and confirmed sales</h2><p className="subtitle">A click records a Smart Cedi visit. A sale appears here after it is verified against Payhip.</p>
          <div className="funnel">
            <div><span>Referral clicks</span><strong>{dashboard.clicks.toLocaleString('en-GH')}</strong></div><progress aria-label="Referral clicks" value={dashboard.clicks} max={Math.max(1, dashboard.clicks, dashboard.conversions)} />
            <div><span>Confirmed sales</span><strong>{dashboard.conversions.toLocaleString('en-GH')}</strong></div><progress aria-label="Confirmed sales" value={dashboard.conversions} max={Math.max(1, dashboard.clicks, dashboard.conversions)} />
          </div></section></>}
        {section === 'Commission' && dashboard && <><CommissionTotals dashboard={dashboard} /><section className="panel panel-pad"><h2>Commission ledger</h2><CommissionRows rows={commissions} /></section></>}
        {section === 'Product Studio' && <Studio token={token} products={products} productLink={productLink} />}
        {section === 'Plan' && <ResourcePane key="plan" token={token} kind="plan" />}
        {section === 'Messages' && <ResourcePane key="message" token={token} kind="message" />}
        {section === 'Follow-ups' && <ResourcePane key="followup" token={token} kind="followup" />}
        {section === 'Ask Tony' && <Tony />}
      </div>
    </main>
  </div>
}

function ShareLink({ url, sample, onCopy }: { url: string; sample: boolean; onCopy: (url: string, label: string) => Promise<void> }) {
  return <div className="hub-share">
    <code>{url}</code>
    {!sample && <button className="button secondary" onClick={() => void onCopy(url, 'Branded link copied.')}><Copy size={16} /> Copy link</button>}
  </div>
}
function Metrics({ dashboard }: { dashboard: HubDashboard }) {
  const rows = [
    { label: 'Referral clicks', value: dashboard.clicks.toLocaleString('en-GH'), Icon: MousePointer2 },
    { label: 'Confirmed sales', value: dashboard.conversions.toLocaleString('en-GH'), Icon: ShoppingBag },
    { label: 'Approved commission', value: money(dashboard.approvedMinor, dashboard.currency), Icon: CircleDollarSign },
    { label: 'Paid commission', value: money(dashboard.paidMinor, dashboard.currency), Icon: Wallet },
  ]
  return <div className="stats">{rows.map(({ label, value, Icon }) => <article className="panel stat" key={label}><span className="stat-icon"><Icon size={19} /></span><p>{label}</p><strong>{value}</strong></article>)}</div>
}
function CommissionTotals({ dashboard }: { dashboard: HubDashboard }) {
  const totals = [['Pending', dashboard.pendingMinor], ['Verified', dashboard.verifiedMinor], ['Approved', dashboard.approvedMinor], ['On hold', dashboard.heldMinor], ['Paid', dashboard.paidMinor]] as const
  return <div className="hub-commission-totals">{totals.map(([label, value]) => <article className="panel stat" key={label}><p>{label}</p><strong>{money(value, dashboard.currency)}</strong></article>)}</div>
}
function CommissionRows({ rows }: { rows: HubCommission[] }) {
  return rows.length === 0 ? <p className="empty">No commissions have been recorded.</p> : <ul className="ledger-list">{rows.map((row) =>
    <li key={row.id}><div><strong>{row.programName ?? 'Payhip sale'}</strong><small>{row.externalReference}{row.createdAt ? ' · ' + date(row.createdAt) : ''}</small>{row.holdReason && <small>{row.holdReason}</small>}</div>
      <span className="status-chip" data-state={row.holdReason ? 'held' : row.status}>{row.holdReason ? 'On hold' : row.status}</span><strong>{money(row.amountMinor, row.currency ?? 'GHS')}</strong></li>)}</ul>
}

function Studio({ token, products, productLink }: { token?: string; products: HubProduct[]; productLink: (product: HubProduct) => string }) {
  const [selected, setSelected] = useState('')
  const [draft, setDraft] = useState('')
  const product = products.find((item) => item.id === selected)
  function choose(id: string) {
    const next = products.find((item) => item.id === id)
    setSelected(id)
    setDraft(next ? next.name + '\n' + next.description + '\n' + productLink(next) + '\nI may earn a commission if you buy through my link.' : '')
  }
  return <div className="hub-stack">
    <section className="panel panel-pad"><h2>Promotion draft</h2><div className="form">
      <label>Product<select value={selected} onChange={(event) => choose(event.target.value)}><option value="">Choose a product</option>{products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    </div></section>
    <ResourcePane key={selected} token={token} kind="content" seedTitle={product?.name} seedBody={draft} />
  </div>
}

const resourceLabels = {
  plan: ['Promotion tasks', 'Add task', 'Task name', 'Notes'],
  followup: ['Follow-up tasks', 'Add follow-up', 'Follow-up name', 'Notes'],
  content: ['Content review', 'Submit for review', 'Title', 'Promotion copy'],
  message: ['Messages with Smart Cedi', 'Send message', 'Subject', 'Message'],
} as const

function ResourcePane({ token, kind, seedTitle, seedBody }: { token?: string; kind: ResourceKind; seedTitle?: string; seedBody?: string }) {
  const [items, setItems] = useState<HubResource[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [heading, action, title, body] = resourceLabels[kind]
  const url = '/api/agent/resources/' + kind
  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
    api<HubResource[]>(url, token, undefined, signal)
      .then((result) => { if (!controller.signal.aborted) setItems(result) })
      .catch((failure) => { if (!controller.signal.aborted) setError(errorText(failure)) })
    return () => controller.abort()
  }, [url, token])
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const title = String(values.get('title')).trim()
    const body = String(values.get('body')).trim()
    setBusy(true); setError('')
    try {
      const row = token ? await api<HubResource>(url, token, { title, body }) : {
        id: crypto.randomUUID(), agentId: 'preview', kind, title, body, status: 'open', isAdmin: false, createdAt: new Date().toISOString(),
      }
      setItems((previous) => [row, ...previous]); form.reset()
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(false) }
  }
  async function toggle(row: HubResource) {
    const status = row.status === 'done' ? 'open' : 'done'
    try {
      if (token) await api(url + '/' + row.id, token, { status }, undefined, 'PUT')
      setItems((previous) => previous.map((item) => item.id === row.id ? { ...item, status } : item))
    } catch (failure) { setError(errorText(failure)) }
  }
  const task = kind === 'plan' || kind === 'followup'
  return <section className="panel panel-pad"><h2>{heading}</h2>
    {preview && <p className="subtitle">Preview entries are kept for this visit only.</p>}
    {error && <p className="error" role="alert">{error}</p>}
    <form className="form" onSubmit={add}>
      <label>{title}<input name="title" maxLength={160} defaultValue={seedTitle} required /></label>
      <label>{body}<textarea name="body" rows={3} maxLength={2000} defaultValue={seedBody} required={!task} /></label>
      <button className="button primary" disabled={busy}><Plus size={17} />{action}</button>
    </form>
    {items.length > 0 && <ul className="hub-resources">{items.map((row) => <li key={row.id}><div><strong>{row.title}</strong>
      <small>{kind === 'message' ? (row.isAdmin ? 'Smart Cedi' : 'You') : row.status} · {date(row.createdAt)}</small>
      {row.body && <p>{row.body}</p>}</div>
      {task && <button className="button secondary" onClick={() => void toggle(row)}>{row.status === 'done' ? 'Reopen' : 'Mark done'}</button>}</li>)}</ul>}
  </section>
}

const guides = [
  { question: 'Which link should I share?', answer: 'Share your general Smart Cedi link when introducing the store. Share the corresponding product link when recommending a particular product.', tags: 'referral product share link general' },
  { question: 'How are purchases credited?', answer: 'Smart Cedi remembers the most recent valid referral for up to 30 days. Checkout uses the configured Payhip link. Payhip must report the sale and commission before Smart Cedi can verify it.', tags: 'tracking sale checkout payhip cookie' },
  { question: 'When am I paid?', answer: 'Smart Cedi checks Payhip’s commission record, approves eligible entries, and records confirmed manual Mobile Money payments. A refund review can place an entry on hold.', tags: 'paid payout mobile money momo commission refund' },
  { question: 'How should I describe an affiliate link?', answer: 'Use accurate product details and tell readers you may earn a commission from their purchase. Submit your caption in Product Studio if you want Smart Cedi to review it.', tags: 'disclosure caption post promotion review' },
]
function Tony() {
  const [query, setQuery] = useState('')
  const terms = query.toLowerCase().trim().split(/\s+/).filter((term) => term.length > 2)
  const matches = guides.filter((guide) => !terms.length || terms.some((term) => (guide.question.toLowerCase() + ' ' + guide.tags).includes(term)))
  return <section className="panel panel-pad"><h2>Smart Cedi help guide</h2><label className="hub-search">Search the guide<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try links, payout, or refunds" /></label>
    {matches.length === 0 && <p className="empty">No matching guide entry. Send your question in Messages.</p>}
    <div className="hub-guides">{matches.map(({ question, answer }) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></section>
}




