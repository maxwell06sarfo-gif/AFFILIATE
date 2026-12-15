import { useRef, useState } from 'react'
import { api, errorText } from './api'
import { parseHundredths } from './admin'
import './commission-import.css'

const headers = ['link_id', 'payhip_reference', 'commission_ghs', 'hold_reason']
type Mapping = { id: string; displayName: string; programName: string; code: string; payhipAffiliateUrl: string | null }
type Row = { n: number; linkId: string; reference: string; amount: string; minor: number; hold: string; mapping?: Mapping; invalid?: string; failed?: string; status?: string }

function readCsv(source: string) {
  const text = source.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let value = ''
  let quoted = false
  let closed = false
  for (let i = 0; i <= text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { value += '"'; i++ }
      else if (char === '"') { quoted = false; closed = true }
      else if (char === undefined) throw new Error('A quoted field is missing its closing quote.')
      else value += char
    } else if (char === undefined || char === ',' || char === '\n' || char === '\r') {
      row.push(value.trim()); value = ''; closed = false
      if (char !== ',') {
        if (row.some(Boolean)) rows.push(row)
        if (rows.length > 101) throw new Error('Import up to 100 sales per file.')
        row = []
        if (char === '\r' && text[i + 1] === '\n') i++
      }
    } else if (char === '"' && !value && !closed) quoted = true
    else if (char === '"' || closed) throw new Error('Check the quote formatting in the CSV.')
    else value += char
  }
  return rows
}

async function getMappings(token: string) {
  const mappings: Mapping[] = []
  for (let offset = 0; ; offset += 200) {
    const page = await api<Mapping[]>('/api/admin/links?offset=' + offset, token)
    mappings.push(...page.filter((item) => item.payhipAffiliateUrl))
    if (page.length < 200) return mappings
  }
}

function previewRows(source: string, mappings: Mapping[]): Row[] {
  const [header, ...rows] = readCsv(source)
  if (header?.length !== headers.length || headers.some((key, index) => header[index]?.toLowerCase() !== key)) {
    throw new Error('Use the four column headers from the CSV template in the order provided.')
  }
  if (!rows.length) throw new Error('The CSV has no sales.')
  const byId = new Map(mappings.map((item) => [item.id.toLowerCase(), item]))
  const seen = new Map<string, number>()
  for (const row of rows) {
    const reference = row[1]?.toLowerCase()
    if (reference) seen.set(reference, 1 + (seen.get(reference) ?? 0))
  }
  return rows.map((values, index) => {
    const [linkId = '', reference = '', amount = '', hold = ''] = values
    const mapping = byId.get(linkId.toLowerCase())
    const row: Row = { n: index + 1, linkId, reference, amount, hold, minor: 0, mapping }
    if (values.length !== headers.length) row.invalid = 'Expected four fields.'
    else if (!mapping) row.invalid = 'No Payhip link mapping matches this ID.'
    else if (!reference || reference.length > 128 || /[\r\n]/.test(reference)) row.invalid = 'Enter a valid Payhip reference.'
    else if ((seen.get(reference.toLowerCase()) ?? 0) > 1) row.invalid = 'Duplicate Payhip reference in this file.'
    else if (hold.length > 400) row.invalid = 'Hold reason exceeds 400 characters.'
    else {
      try {
        row.minor = parseHundredths(amount, 'Commission')
        if (row.minor <= 0 || row.minor > 1_000_000_000_000) row.invalid = 'Enter a positive commission within the allowed range.'
      } catch (failure) { row.invalid = errorText(failure) }
    }
    return row
  })
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function csvCell(value: string) {
  const safe = /^\s*[=+\-@]/.test(value) ? "'" + value : value
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function CommissionImport({ token, onImported }: { token: string; onImported: () => void }) {
  const [rows, setRows] = useState<Row[]>([])
  const [busy, setBusy] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState('')
  const lock = useRef(false)
  const ready = rows.filter((row) => !row.invalid && !row.status)
  const errors = rows.filter((row) => row.invalid || row.failed)

  async function run(work: () => Promise<void>) {
    if (lock.current) return
    lock.current = true
    setBusy(true); setError('')
    try { await work() }
    catch (failure) { setError(errorText(failure)) }
    finally { lock.current = false; setBusy(false) }
  }

  function preview(file: File) {
    return run(async () => {
      setRows([]); setConfirmed(false)
      if (file.size > 256 * 1024) throw new Error('Choose a CSV of 256 KB or less.')
      setRows(previewRows(await file.text(), await getMappings(token)))
    })
  }

  function submit() {
    if (!confirmed || !ready.length) return
    return run(async () => {
      for (const row of ready) {
        try {
          const result = await api<{ status: string }>('/api/admin/commissions', token, {
            linkId: row.linkId, externalReference: row.reference, amountMinor: row.minor, holdReason: row.hold || null,
          })
          setRows((previous) => previous.map((item) => item.n === row.n ? { ...item, status: result.status, failed: undefined } : item))
        } catch (failure) {
          setRows((previous) => previous.map((item) => item.n === row.n ? { ...item, failed: errorText(failure) } : item))
        }
      }
      setConfirmed(false)
      onImported()
    })
  }

  return <section className="panel commission-import">
    <h3>Import Payhip commissions</h3>
    <p>Enter one row per sale. Use the exact Payhip commission in GHS and the ID of the matching affiliate link.</p>
    <div className="smart-admin-actions">
      <button type="button" className="button secondary" onClick={() => download('payhip-commission-template.csv', headers.join(',') + '\r\n')}>Download CSV template</button>
      <button type="button" className="button secondary" disabled={busy} onClick={() => void run(async () => {
        const mappings = await getMappings(token)
        download('payhip-link-mappings.csv', ['link_id,agent,agent_code,product', ...mappings.map((item) =>
          [item.id, item.displayName, item.code, item.programName].map(csvCell).join(','))].join('\r\n'))
      })}>Download link IDs</button>
    </div>
    <label className="commission-import-file">Commission CSV<input type="file" accept=".csv,text/csv" disabled={busy} onChange={(event) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (file) void preview(file)
    }} /></label>
    {busy && <p role="status">Working through the import…</p>}
    {error && <p className="alert" role="alert">{error}</p>}
    {rows.length > 0 && <>
      <p role="status">{ready.filter((row) => !row.failed).length} ready · {rows.filter((row) => row.status).length} recorded · {errors.length} need attention</p>
      <div className="commission-import-scroll" tabIndex={0} role="region" aria-label="Commission import preview">
        <table><thead><tr><th scope="col">Row</th><th scope="col">Payhip reference</th><th scope="col">Agent and product</th><th scope="col">GHS</th><th scope="col">Status</th></tr></thead>
          <tbody>{rows.map((row) => <tr key={row.n}><td>{row.n}</td><td>{row.reference}</td>
            <td>{row.mapping ? row.mapping.displayName + ' · ' + row.mapping.programName : row.linkId}</td><td>{row.amount}</td>
            <td>{row.invalid ?? row.failed ?? (row.status ? 'Recorded · ' + row.status : row.hold ? 'Ready · hold requested' : 'Ready')}</td>
          </tr>)}</tbody>
        </table>
      </div>
      {errors.length > 0 && <button type="button" className="button secondary" onClick={() => download('payhip-import-errors.csv', [
        [...headers, 'error'].join(','), ...errors.map((row) => [row.linkId, row.reference, row.amount, row.hold, row.invalid ?? row.failed ?? ''].map(csvCell).join(',')),
      ].join('\r\n'))}>Download row errors</button>}
      {ready.length > 0 && <>
        <label><input type="checkbox" checked={confirmed} disabled={busy} onChange={(event) => setConfirmed(event.target.checked)} /> I checked the Payhip references, link mappings and exact commissions.</label>
        <button type="button" className="button primary" disabled={busy || !confirmed} onClick={() => void submit()}>
          {ready.every((row) => row.failed) ? 'Retry failed rows' : 'Import valid rows'}
        </button>
      </>}
    </>}
  </section>
}
