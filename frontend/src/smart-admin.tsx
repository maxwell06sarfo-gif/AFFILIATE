import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Admin, parseHundredths } from './admin'
import { api, date, errorText, money } from './api'
import { Brand } from './brand'
import { Activity, Box, Check, CircleDollarSign, LayoutDashboard, Link2, Settings, Wallet } from './icons'
import './smart-admin.css'

const sections = ['Overview', 'Agents', 'Products', 'Affiliate Links', 'Payhip Mapping', 'Commissions',
  'Reconciliation', 'Payouts', 'Content Review', 'Messages', 'Performance', 'Settings'] as const
type Section = typeof sections[number]
const sectionIcons = {
  Overview: LayoutDashboard, Agents: Activity, Products: Box, 'Affiliate Links': Link2, 'Payhip Mapping': Link2,
  Commissions: CircleDollarSign, Reconciliation: Check, Payouts: Wallet, 'Content Review': Check,
  Messages: Activity, Performance: Activity, Settings,
} satisfies Record<Section, typeof Activity>
type AgentState = 'pending' | 'approved' | 'rejected' | 'suspended'
type CommissionState = 'pending' | 'verified' | 'approved' | 'held' | 'paid'
type Agent = { id: string; agentCode: string; displayName: string; status: AgentState; payoutPreference?: string | null; createdAt: string; clicks?: number; conversions?: number; paidMinor?: number; hasPayhipAutoMapping?: boolean }
type Mapping = { id: string; agentId: string; displayName: string; programId: string; programName: string; code: string;
  payhipAffiliateUrl: string | null; mappingSource?: 'manual' | 'automatic' | null; url?: string }
type CatalogItem = { id: string; name: string; isActive: boolean; payhipAutoEligible?: boolean }
type Commission = { id: string; linkId: string; affiliateId: string; amountMinor: number; currency: string; externalReference: string;
  status: CommissionState; holdReason: string | null; createdAt: string; updatedAt: string; payoutId: string | null;
  requiresAmountReview?: boolean }
type Payout = { id: string; affiliateId: string; reference: string; amountMinor: number; currency: string; paidAt: string;
  mobileMoneyNetwork?: string | null; recipientLastFour?: string | null }
type Resource = { id: string; agentId: string; agentName: string; title: string; body: string; status: string;
  isAdmin: boolean; createdAt: string }

const agentStates: AgentState[] = ['pending', 'approved', 'rejected', 'suspended']
const commissionStates: CommissionState[] = ['pending', 'verified', 'approved', 'held', 'paid']
const agentActions: Record<AgentState, [string, AgentState][]> = {
  pending: [['Approve', 'approved'], ['Reject', 'rejected']],
  approved: [['Suspend', 'suspended']],
  rejected: [['Reopen application', 'pending'], ['Approve', 'approved']],
  suspended: [['Reactivate', 'approved']],
}
const nextCommissionState: Partial<Record<CommissionState, [string, CommissionState]>> = {
  pending: ['Verify', 'verified'], verified: ['Approve', 'approved'], held: ['Release to review', 'pending'],
}

export function SmartAdmin({ token }: { token: string }) {
  const [section, setSection] = useState<Section>('Overview')
  const [revision, setRevision] = useState(0)
  const access = useAdminQuery<{ isAdmin: boolean }>('/api/admin/access', token, revision)
  const refresh = () => setRevision((value) => value + 1)

  function renderSection() {
    switch (section) {
      case 'Overview': return <Overview token={token} go={setSection} />
      case 'Agents': return <Agents token={token} />
      case 'Products': return <Admin token={token} embedded />
      case 'Affiliate Links': return <Links token={token} />
      case 'Payhip Mapping': return <PayhipMapping token={token} openProducts={() => setSection('Products')} />
      case 'Commissions': return <Commissions token={token} />
      case 'Reconciliation': return <Reconciliation token={token} openMapping={() => setSection('Payhip Mapping')} />
      case 'Payouts': return <Payouts token={token} />
      case 'Content Review': return <Resources token={token} kind="content" />
      case 'Messages': return <Resources token={token} kind="message" />
      case 'Performance': return <Performance token={token} />
      case 'Settings': return <Deferred text="Administrator access is managed through deployment settings. Payhip product URLs and agent affiliate URLs can be managed in Products and Payhip Mapping." />
    }
  }

  return <main className="admin smart-admin">
    <header className="page-head smart-admin-header">
      <div><h1>Smart Cedi Admin</h1><p className="subtitle">Manage agents, Payhip sales and commission payouts.</p></div>
      <div className="smart-admin-actions"><a className="button secondary" href="/">Agent workspace</a><a className="button quiet" href="/logout">Sign out</a></div>
    </header>
    {access.error ? <Feedback error={access.error} retry={refresh} /> : !access.data ? <Loading /> : !access.data.isAdmin
      ? <Feedback error="An administrator account is required." />
      : <div className="smart-admin-layout">
        <aside className="smart-admin-sidebar"><Brand />
          <nav className="smart-admin-nav" aria-label="Admin sections">
            {sections.map((name) => {
              const Icon = sectionIcons[name]
              return <button type="button" key={name} aria-current={section === name ? 'page' : undefined}
                onClick={() => setSection(name)}><Icon size={17} />{name}</button>
            })}
          </nav>
        </aside>
        <div className="smart-admin-section" key={section}>
          <h2 className="smart-admin-title">{section}</h2>
          {renderSection()}
        </div>
      </div>}
  </main>
}

function useAdminQuery<T>(path: string | null, token: string, revision = 0): { data?: T; error?: string } {
  const [result, setResult] = useState<{ path: string; token: string; data?: T; error?: string }>()
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
    api<T>(path, token, undefined, signal)
      .then((data) => { if (!controller.signal.aborted) setResult({ path, token, data }) })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setResult({ path, token, error: errorText(failure) })
      })
    return () => controller.abort()
  }, [path, token, revision])
  return result?.path === path && result.token === token ? result : {}
}

function useAdminPage<T>(path: string | null, token: string, revision = 0, size = 200) {
  const [position, setPosition] = useState({ path, offset: 0 })
  const offset = position.path === path ? position.offset : 0
  const query = useAdminQuery<T[]>(path ? `${path}${path.includes('?') ? '&' : '?'}offset=${offset}` : null, token, revision)
  const setOffset = (nextOffset: number) => setPosition({ path, offset: nextOffset })
  return { query, offset, size, setOffset }
}

function Pages({ page, disabled }: { page: ReturnType<typeof useAdminPage<unknown>>; disabled?: boolean }) {
  const count = page.query.data?.length ?? 0
  if (page.offset === 0 && count < page.size) return null
  return <div className="smart-admin-actions smart-admin-pages">
    <button type="button" className="button secondary" disabled={disabled || page.offset === 0}
      onClick={() => page.setOffset(page.offset - page.size)}>Previous</button>
    <span>Page {1 + page.offset / page.size}</span>
    <button type="button" className="button secondary" disabled={disabled || count < page.size}
      onClick={() => page.setOffset(page.offset + page.size)}>Next</button>
  </div>
}

function PagedPicker<T extends { id: string }>({ path, token, label, placeholder, chosen, choose, describe, include, disabled, empty, revision }: {
  path: string; token: string; label: string; placeholder: string; chosen?: T; choose: (item: T | undefined) => void;
  describe: (item: T) => string; include?: (item: T) => boolean; disabled?: boolean; empty?: ReactNode; revision?: number;
}) {
  const page = useAdminPage<T>(path, token, revision)
  const options = page.query.data?.filter(include ?? (() => true)) ?? []
  if (chosen && !options.some((item) => item.id === chosen.id)) options.unshift(chosen)
  return <div className="smart-admin-picker">
    <label>{label}<select required value={chosen?.id ?? ''} disabled={disabled} onChange={(event) => {
      choose(options.find((item) => item.id === event.target.value))
    }}><option value="">{placeholder}</option>{options.map((item) => <option key={item.id} value={item.id}>{describe(item)}</option>)}</select></label>
    <Feedback error={page.query.error} />
    {page.query.data && options.length === 0 && empty && <div className="smart-admin-picker-empty">{empty}</div>}
    <Pages page={page} disabled={disabled} />
  </div>
}

function Loading() { return <p className="empty" role="status">Loading…</p> }

function Feedback({ error, notice, retry }: { error?: string; notice?: string; retry?: () => void }) {
  return <>{error && <div className="alert" role="alert">{error}{retry && <button type="button" className="button quiet" onClick={retry}>Retry</button>}</div>}
    {notice && <div className="notice" role="status">{notice}</div>}</>
}

function Deferred({ text }: { text: string }) { return <section className="panel smart-admin-panel"><p>{text}</p></section> }

function Records<T>({ data, error, empty, children }: { data?: T[]; error?: string; empty: string; children: (data: T[]) => ReactNode }) {
  if (error) return <Feedback error={error} />
  if (!data) return <Loading />
  return data.length ? children(data) : <p className="empty">{empty}</p>
}

function State({ state }: { state: string }) { return <span className={'smart-admin-state state-' + state}>{state}</span> }

type ChartBar = { label: string; value: number; text?: string; action?: ReactNode }

function BarChart({ title, description, rows }: { title: string; description?: string; rows: ChartBar[] }) {
  const maximum = Math.max(1, ...rows.map(({ value }) => value))
  return <figure className="panel smart-admin-panel admin-chart">
    <figcaption><h3>{title}</h3>{description && <p>{description}</p>}</figcaption>
    <ul className="admin-chart-bars">
      {rows.map(({ label, value, text, action }) => <li key={label}>
        <div className="admin-chart-label"><span>{label}</span><strong>{text ?? value.toLocaleString('en-GH')}</strong></div>
        <progress aria-hidden="true" value={value} max={maximum} />
        {action}
      </li>)}
    </ul>
  </figure>
}

function Overview({ token, go }: { token: string; go: (section: Section) => void }) {
  const pendingAgents = useAdminQuery<Agent[]>('/api/admin/agents?status=pending', token)
  const pendingSales = useAdminQuery<Commission[]>('/api/admin/commissions?status=pending', token)
  const approvedSales = useAdminQuery<Commission[]>('/api/admin/commissions?status=approved', token)
  const queues = [
    ['Agent applications', pendingAgents, 'Agents'],
    ['Commissions to verify', pendingSales, 'Commissions'],
    ['Commissions approved for payout', approvedSales, 'Payouts'],
  ] as const
  const rows = queues.flatMap(([label, { data }, destination]) => data
    ? [{ label, value: data.length, text: data.length === 200 ? '200+' : undefined,
      action: <button type="button" className="button secondary" onClick={() => go(destination)}>Open {destination.toLowerCase()}</button> }]
    : [])
  const failed = queues.filter(([, query]) => query.error).map(([label]) => label)
  return <div className="smart-admin-stack">
    {failed.length > 0 && <Feedback error={`Could not load: ${failed.join(', ')}.`} />}
    {rows.length > 0 && <BarChart title="Review queues"
      description="Items awaiting review or payout. Each queue shows up to 200 loaded records." rows={rows} />}
    {rows.length + failed.length < queues.length && <Loading />}
  </div>
}

function Agents({ token }: { token: string }) {
  const [filter, setFilter] = useState<AgentState | ''>('')
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState<string>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const agents = useAdminPage<Agent>('/api/admin/agents' + (filter ? '?status=' + filter : ''), token, revision)

  async function update(agent: Agent, status: AgentState) {
    setBusy(agent.id); setError(''); setNotice('')
    try {
      await api('/api/admin/agents/' + agent.id + '/status', token, { status }, undefined, 'PUT')
      setNotice(`${agent.displayName} is now ${status}.`)
      setRevision((value) => value + 1)
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(undefined) }
  }

  return <section className="panel smart-admin-panel">
    <label className="smart-admin-label">Status<select value={filter} onChange={(event) => setFilter(event.target.value as AgentState | '')}>
      <option value="">All statuses</option>{agentStates.map((status) => <option key={status}>{status}</option>)}
    </select></label>
    <Feedback error={error} notice={notice} />
    <Records {...agents.query} empty="No agents match this status.">{(rows) => <ul className="smart-admin-records">{rows.map((agent) => <li key={agent.id}>
      <div><strong>{agent.displayName}</strong><small>{agent.agentCode} · Applied {date(agent.createdAt)}</small></div>
      <State state={agent.status} />
      <div className="smart-admin-actions">{agentActions[agent.status]?.map(([label, status]) => <button type="button" className="button secondary" key={status}
        disabled={Boolean(busy)} onClick={() => void update(agent, status)}>{busy === agent.id ? 'Updating…' : label}</button>)}</div>
    </li>)}</ul>}</Records><Pages page={agents} />
  </section>
}

function Links({ token }: { token: string }) {
  const links = useAdminPage<Mapping>('/api/admin/links', token)
  return <section className="panel smart-admin-panel"><Records {...links.query} empty="No agent links have been assigned.">{(rows) => <ul className="smart-admin-records">
    {rows.map((link) => <li key={link.id}><div><strong>{link.programName}</strong><small>{link.displayName} · {link.code}</small></div>
      {link.url && <a className="button secondary" href={link.url} target="_blank" rel="noopener noreferrer">Open share link</a>}
      {link.payhipAffiliateUrl ? <><span className="smart-admin-muted">{link.mappingSource === 'automatic' ? 'Automatic' : 'Manual'}</span>
        <a className="button secondary" href={link.payhipAffiliateUrl} target="_blank" rel="noopener noreferrer">Open Payhip URL</a></>
        : <span className="smart-admin-muted">Mapping needed</span>}</li>)}
  </ul>}</Records><Pages page={links} /></section>
}

function Resources({ token, kind }: { token: string; kind: 'content' | 'message' }) {
  const [agentId, setAgentId] = useState('')
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState<string>()
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const agents = useAdminQuery<Agent[]>('/api/admin/agents', token)
  const records = useAdminPage<Resource>(`/api/admin/resources/${kind}` + (agentId ? '?agentId=' + agentId : ''), token, revision, 100)
  const messages = kind === 'message'

  async function review(id: string, status: 'approved' | 'changes-requested') {
    setBusy(id); setNotice(''); setError('')
    try {
      await api(`/api/admin/resources/content/${id}`, token, { status }, undefined, 'PUT')
      setNotice(status === 'approved' ? 'Submission approved.' : 'Changes requested.')
      setRevision((value) => value + 1)
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(undefined) }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const title = String(fields.get('title')).trim()
    const body = String(fields.get('body')).trim()
    if (!title || !body) { setError('Enter a subject and message.'); return }
    setBusy('message'); setNotice(''); setError('')
    try {
      await api('/api/admin/resources/message', token, { agentId, title, body })
      form.reset()
      setNotice('Message sent.')
      setRevision((value) => value + 1)
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(undefined) }
  }

  return <div className="smart-admin-stack">
    <section className="panel smart-admin-panel">
      <label className="smart-admin-label">Agent<select value={agentId} disabled={Boolean(busy)} onChange={(event) => setAgentId(event.target.value)}>
        <option value="">All agents</option>{agents.data?.map((agent) => <option key={agent.id} value={agent.id}>{agent.displayName} · {agent.agentCode}</option>)}
      </select></label>
      <Feedback error={error || agents.error} notice={notice} />
      {messages && agents.data?.find((agent) => agent.id === agentId)?.status === 'approved' && <form className="form" onSubmit={send}>
        <label>Subject<input name="title" maxLength={160} required /></label>
        <label>Message<textarea name="body" rows={4} maxLength={2000} required /></label>
        <button className="button primary" disabled={Boolean(busy)}>{busy ? 'Sending…' : 'Send message'}</button>
      </form>}
      {messages && !agentId && <p>Select an approved agent to send a message.</p>}
      {messages && agentId && agents.data?.find((agent) => agent.id === agentId)?.status !== 'approved' && <p>This agent can receive messages after approval.</p>}
    </section>
    <section className="panel smart-admin-panel"><h3>{messages ? 'Message history' : 'Agent submissions'}</h3>
      <Records {...records.query} empty={messages ? 'No messages for this selection.' : 'No content submissions for this selection.'}>{(rows) => <ul className="smart-admin-records">
        {rows.map((record) => <li key={record.id}><div><strong>{record.title}</strong><small>
          {messages && record.isAdmin ? 'Admin to ' : ''}{record.agentName} · {date(record.createdAt)}</small>
          <p className="smart-admin-body">{record.body}</p></div>
          {!messages && <><State state={record.status.replaceAll('-', ' ')} /><div className="smart-admin-actions">
            {record.status !== 'approved' && <button type="button" className="button secondary" disabled={Boolean(busy)}
              onClick={() => void review(record.id, 'approved')}>Approve</button>}
            {record.status !== 'changes-requested' && <button type="button" className="button quiet" disabled={Boolean(busy)}
              onClick={() => void review(record.id, 'changes-requested')}>Request changes</button>}
          </div></>}
        </li>)}
      </ul>}</Records><Pages page={records} />
    </section>
  </div>
}

function PayhipMapping({ token, openProducts }: { token: string; openProducts: () => void }) {
  const [agent, setAgent] = useState<Agent>()
  const [product, setProduct] = useState<CatalogItem>()
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const links = useAdminQuery<Mapping[]>(agent && product ? `/api/admin/links?agentId=${agent.id}&programId=${product.id}` : null, token, revision)
  const existing = links.data?.[0]
  const canEdit = Boolean(links.data)
  const hasManual = Boolean(existing?.payhipAffiliateUrl && existing.mappingSource !== 'automatic')

  async function saveManual(payhipAffiliateUrl: string | null) {
    if (!agent || !product) return
    setBusy(true); setError(''); setNotice('')
    try {
      await api(`/api/admin/agents/${agent.id}/programs/${product.id}/payhip`, token, { payhipAffiliateUrl }, undefined, 'PUT')
      setNotice(payhipAffiliateUrl ? 'Manual Payhip link saved.' : 'Manual link removed. Eligible products can use the automatic mapping.')
      setRevision((value) => value + 1)
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(false) }
  }

  async function saveAutomatic(affiliateUrl: string | null, allProductsConfirmed: boolean, form?: HTMLFormElement) {
    if (!agent) return
    setBusy(true); setError(''); setNotice('')
    try {
      await api<void>(`/api/admin/agents/${agent.id}/payhip`, token, { affiliateUrl, allProductsConfirmed }, undefined, 'PUT')
      form?.reset()
      setAgent({ ...agent, hasPayhipAutoMapping: Boolean(affiliateUrl) })
      setNotice(affiliateUrl ? 'Automatic Payhip mapping enabled for this agent.' : 'Automatic mapping removed. Manual product links are still active.')
      setRevision((value) => value + 1)
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(false) }
  }

  function pickAgent(next?: Agent) {
    setAgent(next)
    setError('')
    setNotice('')
  }

  return <div className="smart-admin-stack">
    <section className="panel smart-admin-panel">
      <PagedPicker path="/api/admin/agents?status=approved" token={token} label="Agent" placeholder="Select an approved agent"
        chosen={agent} choose={pickAgent} describe={(item) => `${item.displayName} · ${item.agentCode}`} disabled={busy} revision={revision}
        empty={<p>No approved agents on this page. Approve an agent in Agents before assigning Payhip links.</p>} />
    </section>
    <Feedback error={error || links.error} notice={notice} retry={links.error ? () => setRevision((value) => value + 1) : undefined} />
    {!agent ? <p className="panel empty">Select an approved agent to set up automatic mapping or a manual product link.</p> : <>
      <section className="panel smart-admin-panel">
        <h3>Automatic mapping</h3>
        <p>Use one Payhip affiliate link for all eligible products. In Payhip, allow this affiliate to promote all products. In Smart Cedi, enable automatic mapping on each eligible product.</p>
        <div className="smart-admin-actions">
          <button type="button" className="button quiet" disabled={busy} onClick={openProducts}>Open products</button>
          <a href="https://help.payhip.com/article/214-becoming-an-affiliate" target="_blank" rel="noopener noreferrer">Find affiliate links in Payhip</a>
        </div>
        {agent.hasPayhipAutoMapping && <p className="smart-admin-mapping-state">Automatic mapping is enabled for this agent.</p>}
        <form className="form" key={agent.id + String(agent.hasPayhipAutoMapping)} onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const data = new FormData(form)
          void saveAutomatic(String(data.get('affiliateUrl')).trim(), data.get('allProductsConfirmed') === 'on', form)
        }}>
          <label>Affiliate link from Payhip<input name="affiliateUrl" type="url" required maxLength={2048}
            placeholder="https://payhip.com/b/product/affiliate-key" disabled={busy} /></label>
          <label className="checkbox smart-admin-mapping-confirmation"><input name="allProductsConfirmed" type="checkbox" required disabled={busy} />
            I confirmed that this agent can promote all products in Payhip.</label>
          <div className="smart-admin-actions">
            <button className="button primary" disabled={busy}>{agent.hasPayhipAutoMapping ? 'Replace automatic mapping' : 'Enable automatic mapping'}</button>
            {agent.hasPayhipAutoMapping && <button type="button" className="button secondary" disabled={busy} onClick={() => {
              if (window.confirm('Remove automatic mapping for this agent? Product links without a manual override will use the regular Payhip checkout.'))
                void saveAutomatic(null, false)
            }}>Remove automatic mapping</button>}
          </div>
        </form>
      </section>
      <section className="panel smart-admin-panel">
        <h3>Manual product link</h3>
        <p>Copy the affiliate URL for this agent and product from Payhip. A manual link takes priority over automatic mapping.</p>
        <form className="form" onSubmit={(event) => {
          event.preventDefault()
          void saveManual(String(new FormData(event.currentTarget).get('url')).trim())
        }}>
        <PagedPicker path="/api/admin/programs" token={token} label="Product" placeholder="Select a product"
          chosen={product} choose={(next) => { setProduct(next); setError(''); setNotice('') }}
          describe={(item) => item.payhipAutoEligible ? item.name + ' · Automatic eligible' : item.name}
          include={(item) => item.isActive} disabled={busy}
          empty={<p>No published products on this page. Open Products to publish a Payhip product.</p>} />
        {canEdit && <p className="smart-admin-mapping-state">{hasManual ? 'A manual link is active.' :
          existing?.mappingSource === 'automatic' ? 'This product currently uses automatic mapping.' :
            'This product has no Payhip affiliate link for the selected agent.'}</p>}
        <label>Payhip affiliate URL<input key={[agent.id, product?.id, existing?.mappingSource, existing?.payhipAffiliateUrl].join('|')}
          name="url" type="url" required maxLength={2048} placeholder="https://payhip.com/b/product/affiliate-key"
          defaultValue={hasManual ? existing?.payhipAffiliateUrl ?? '' : ''} disabled={busy || !canEdit} /></label>
        <div className="smart-admin-actions">
          <button className="button primary" disabled={busy || !canEdit}>Save manual link</button>
          {hasManual && <button type="button" className="button secondary" disabled={busy} onClick={() => void saveManual(null)}>Remove manual link</button>}
        </div>
        </form>
      </section>
    </>}
  </div>
}

function Commissions({ token }: { token: string }) {
  const [filter, setFilter] = useState<CommissionState | ''>('')
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState<string>()
  const [holdId, setHoldId] = useState<string>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const commissions = useAdminPage<Commission>('/api/admin/commissions' + (filter ? '?status=' + filter : ''), token, revision)

  async function change(row: Commission, status: CommissionState, holdReason?: string) {
    setBusy(row.id); setError(''); setNotice('')
    try {
      await api(`/api/admin/commissions/${row.id}/status`, token, { status, holdReason }, undefined, 'PUT')
      setNotice(`Commission ${row.externalReference} is now ${status}.`)
      setHoldId(undefined)
      setRevision((value) => value + 1)
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(undefined) }
  }

  return <section className="panel smart-admin-panel">
    <label className="smart-admin-label">Status<select value={filter} onChange={(event) => setFilter(event.target.value as CommissionState | '')}>
      <option value="">All statuses</option>{commissionStates.map((state) => <option key={state}>{state}</option>)}
    </select></label>
    <Feedback error={error} notice={notice} />
    <Records {...commissions.query} empty="No commissions match this status.">{(rows) => <ul className="smart-admin-records">{rows.map((row) => {
      const next = nextCommissionState[row.status]
      return <li key={row.id}><div><strong>{money(row.amountMinor, row.currency)}</strong><small>{row.externalReference} · {date(row.createdAt)}</small>
        {row.requiresAmountReview && <small>Above GHS 5.00. Check the exact amount against the Payhip report.</small>}
        {row.holdReason && <small>Hold reason: {row.holdReason}</small>}</div><State state={row.status} />
        <div className="smart-admin-actions">
          {next && <button type="button" className="button secondary" disabled={Boolean(busy)} onClick={() => void change(row, next[1])}>{next[0]}</button>}
          {row.status !== 'paid' && row.status !== 'held' && <button type="button" className="button quiet" disabled={Boolean(busy)}
            onClick={() => setHoldId(holdId === row.id ? undefined : row.id)}>{holdId === row.id ? 'Cancel hold' : 'Place hold'}</button>}
        </div>
        {holdId === row.id && <form className="form smart-admin-wide" onSubmit={(event) => {
          event.preventDefault()
          const reason = String(new FormData(event.currentTarget).get('reason')).trim()
          if (reason) void change(row, 'held', reason)
        }}><label>Hold reason<input name="reason" required maxLength={400} placeholder="Refund under review" /></label>
          <button className="button primary" disabled={Boolean(busy)}>Confirm hold</button></form>}
      </li>
    })}</ul>}</Records><Pages page={commissions} />
  </section>
}

function Reconciliation({ token, openMapping }: { token: string; openMapping: () => void }) {
  const [reference, setReference] = useState('')
  const [offset, setOffset] = useState(0)
  const [revision, setRevision] = useState(0)
  const inbox = useAdminQuery<{ configured: boolean; rows: {
    transactionId: string; product?: string; soldAt: string; status: string; flags: string[]
  }[] }>('/api/admin/payhip/inbox?offset=' + offset, token, revision)
  const [mapping, setMapping] = useState<Mapping>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function reconcile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!mapping) return
    const form = event.currentTarget
    const values = new FormData(form)
    setBusy(true); setNotice(''); setError('')
    try {
      const holdReason = String(values.get('holdReason')).trim()
      const amountMinor = parseHundredths(String(values.get('amount')), 'Payhip commission')
      if (amountMinor <= 0) throw new Error('Enter a positive Payhip commission amount.')
      const time = String(values.get('reportedAt'))
      const saved = await api<Commission>('/api/admin/commissions', token, {
        linkId: mapping.id, externalReference: String(values.get('reference')).trim(), amountMinor,
        holdReason: holdReason || null, reportedAt: time ? new Date(time).toISOString() : null,
      })
      setNotice(`${saved.externalReference} recorded as ${saved.status}.`)
      form.reset(); setMapping(undefined); setReference('')
      setRevision(value => value + 1)
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(false) }
  }

  return <div className="form">
    <section className="panel smart-admin-panel">
      <h3>Payhip sales for review</h3>
      <Feedback error={inbox.error} />
      {inbox.data && !inbox.data.configured && <p>Automatic sales alerts need a Payhip webhook key on the API. You can still import the commission report below.</p>}
      {inbox.data?.configured && !inbox.data.rows.length && <p>No sales on this page need review.</p>}
      <ul className="smart-admin-records">{inbox.data?.rows.map(row =>
        <li key={row.transactionId}>
          <div><strong>{row.product ?? 'Check product in Payhip'}</strong>
            <small>{row.transactionId} · {date(row.soldAt)} · {row.status}</small>
            {row.flags.length > 0 && <small>{row.flags.join(', ').replaceAll('_', ' ')}</small>}
          </div>
          {row.status === 'open' && <button type="button" className="button secondary" disabled={busy}
            onClick={() => { setReference(row.transactionId); setMapping(undefined); setNotice(''); setError('') }}>
            {reference === row.transactionId ? 'Selected' : 'Use reference'}
          </button>}
        </li>)}</ul>
      <div className="smart-admin-actions">
        {offset > 0 && <button className="button secondary" onClick={() => setOffset(offset - 50)}>Previous</button>}
        <button className="button secondary" onClick={() => setRevision(value => value + 1)}>Refresh sales</button>
        {inbox.data?.rows.length === 50 && <button className="button secondary" onClick={() => setOffset(offset + 50)}>Next</button>}
      </div>
    </section>
    <CommissionImport token={token} onImported={() => setRevision(value => value + 1)} />
    <section className="panel smart-admin-panel"><p>Match each sale in the Payhip report to an agent link. Enter the exact commission reported by Payhip in GHS.</p>
    <Feedback error={error} notice={notice} />
    <form className="form" onSubmit={reconcile}>
      <PagedPicker path="/api/admin/links" token={token} label="Agent and product" placeholder="Select a mapped affiliate link"
        chosen={mapping} choose={setMapping} include={(item) => Boolean(item.payhipAffiliateUrl)}
        describe={(item) => `${item.displayName} · ${item.programName} · ${item.code}`} disabled={busy}
        empty={<><p>No mapped affiliate links on this page. Set up a Payhip link before recording a sale.</p>
          <button type="button" className="button secondary" onClick={openMapping}>Open Payhip Mapping</button></>} />
      <div className="form-row"><label>Payhip sale reference<input name="reference" value={reference} onChange={event => setReference(event.target.value)} required maxLength={128} /></label>
        <label>Payhip commission (GHS)<input name="amount" type="number" required min="0.01" step="0.01" /></label></div>
      <label>Payhip sale date and time (optional, local time)<input name="reportedAt" type="datetime-local" /></label>
      <label>Hold reason (optional)<textarea name="holdReason" rows={2} maxLength={400} placeholder="Add a reason if the sale needs a refund hold" /></label>
      <button className="button primary" disabled={busy || !mapping}>{busy ? 'Recording…' : 'Record Payhip sale'}</button>
    </form>
  </section></div>
}

function Payouts({ token }: { token: string }) {
  const [agent, setAgent] = useState<Agent>()
  const affiliateId = agent?.id
  const [selected, setSelected] = useState<string[]>([])
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const agents = useAdminQuery<Agent[]>('/api/admin/agents', token)
  const candidates = useAdminPage<Commission>(affiliateId ? `/api/admin/commissions?status=approved&affiliateId=${affiliateId}` : null, token, revision)
  const payouts = useAdminPage<Payout>('/api/admin/payouts', token, revision)
  const eligible = candidates.query.data?.filter((row) => selected.includes(row.id)) ?? []
  const amount = eligible.reduce((sum, row) => sum + row.amountMinor, 0)

  async function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!affiliateId || eligible.length === 0) return
    const form = event.currentTarget
    const values = new FormData(form)
    setBusy(true); setNotice(''); setError('')
    try {
      const payout = await api<Payout>('/api/admin/payouts', token, {
        affiliateId, commissionIds: eligible.map((row) => row.id),
        reference: String(values.get('reference')).trim(), mobileMoneyNetwork: String(values.get('network')),
        recipientLastFour: String(values.get('lastFour')).trim(),
      })
      setNotice(`${money(payout.amountMinor, payout.currency)} recorded under ${payout.reference}.`)
      form.reset(); setSelected([])
      setRevision((value) => value + 1)
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(false) }
  }

  return <div className="smart-admin-stack">
    <section className="panel smart-admin-panel"><h3>Confirm a manual MoMo payout</h3>
      <p>Send the transfer through your MoMo provider before recording it here.</p>
      <Feedback error={error || agents.error} notice={notice} />
      <form className="form" onSubmit={record}>
        <PagedPicker path="/api/admin/agents?status=approved" token={token} label="Agent" placeholder="Select an approved agent"
          chosen={agent} choose={(item) => { setAgent(item); setSelected([]) }}
          describe={(item) => `${item.displayName} · ${item.agentCode}`} disabled={busy} />
        {affiliateId && <Records {...candidates.query} empty="No approved commissions on this page.">{(rows) => <fieldset className="smart-admin-fieldset">
          <legend>Approved commissions</legend>{rows.map((row) => <label className="checkbox" key={row.id}>
            <input type="checkbox" value={row.id} checked={selected.includes(row.id)} disabled={busy || selected.length >= 100 && !selected.includes(row.id)} onChange={(event) => {
              const checked = event.target.checked
              setSelected((previous) => checked ? [...previous, row.id] : previous.filter((id) => id !== row.id))
            }} /> {row.externalReference} · {money(row.amountMinor, row.currency)}</label>)}
        </fieldset>}</Records>}
        {affiliateId && <Pages page={{ ...candidates, setOffset: (offset) => { setSelected([]); candidates.setOffset(offset) } }} disabled={busy} />}
        <strong>Selected total {money(amount, eligible[0]?.currency ?? 'GHS')}</strong>
        <label>MoMo transfer reference<input name="reference" required maxLength={128} /></label>
        <div className="form-row">
          <label>Mobile money network<select name="network" required defaultValue=""><option value="">Select a network</option><option>MTN</option><option>Telecel</option><option>AT</option></select></label>
          <label>Recipient’s last four digits<input name="lastFour" required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} /></label>
        </div>
        <label className="checkbox"><input name="confirmed" type="checkbox" required /> I completed this transfer and checked its reference.</label>
        <button className="button primary" disabled={busy || eligible.length === 0}>{busy ? 'Recording…' : 'Record completed transfer'}</button>
      </form>
    </section>
    <section className="panel smart-admin-panel"><h3>Payout history</h3>
      <Records {...payouts.query} empty="No payouts have been recorded.">{(rows) => <ul className="smart-admin-records">{rows.map((row) => <li key={row.id}>
        <div><strong>{row.reference}</strong><small>{agents.data?.find((agent) => agent.id === row.affiliateId)?.displayName ?? 'Agent'} · {date(row.paidAt)}</small>
          {row.mobileMoneyNetwork && row.recipientLastFour && <small>{row.mobileMoneyNetwork} · ending {row.recipientLastFour}</small>}</div>
        <strong>{money(row.amountMinor, row.currency)}</strong>
      </li>)}</ul>}</Records><Pages page={payouts} />
    </section>
  </div>
}

function Performance({ token }: { token: string }) {
  const [agent, setAgent] = useState<Agent>()
  const commissions = useAdminQuery<Commission[]>(agent ? `/api/admin/commissions?affiliateId=${agent.id}` : null, token)
  return <div className="smart-admin-stack">
    <section className="panel smart-admin-panel">
      <PagedPicker path="/api/admin/agents" token={token} label="Agent" placeholder="Select an agent"
        chosen={agent} describe={(item) => item.displayName + ' · ' + item.agentCode} choose={setAgent} />
    </section>
    {agent && <>
      <div className="admin-chart-grid">
        {agent.clicks != null && agent.conversions != null && <BarChart title="Referral activity"
          description="All-time counts for the selected agent."
          rows={[{ label: 'Referral clicks', value: agent.clicks }, { label: 'Confirmed sales', value: agent.conversions }]} />}
        {agent.paidMinor != null && <section className="panel smart-admin-panel">
          <h3>Total paid</h3><p className="smart-admin-number">{money(agent.paidMinor, 'GHS')}</p>
          <p className="smart-admin-muted">All-time confirmed payouts.</p>
        </section>}
      </div>
      <Records {...commissions} empty="No Payhip commissions for this agent.">{(records) => <BarChart
        title="Commission amounts by status" description="Totals in Ghana cedis for the 200 most recent records."
        rows={commissionStates.map((state) => {
          const matching = records.filter((record) => record.status === state)
          const value = matching.reduce((total, record) => total + record.amountMinor, 0)
          const label = state === 'held' ? 'On hold' : state[0].toUpperCase() + state.slice(1)
          return { label: `${label} · ${matching.length} ${matching.length === 1 ? 'record' : 'records'}`, value, text: money(value, 'GHS') }
        })} />}</Records>
    </>}
  </div>
}

import { CommissionImport } from './CommissionImport'
