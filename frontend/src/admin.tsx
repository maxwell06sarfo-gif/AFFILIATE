import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, Box, ImagePlus, Save } from './icons'
import { api, errorText, money } from './api'
import type { Program } from './api'

type Product = Program & {
  priceMinor: number; currency: string; isActive: boolean; photoId: string | null
  slug?: string | null; payhipProductUrl?: string | null; payhipAutoEligible?: boolean
}

export function Admin({ token, embedded = false }: { token: string; embedded?: boolean }) {
  const [products, setProducts] = useState<Product[]>()
  const [selected, setSelected] = useState<Product>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [revision, setRevision] = useState(0)
  const [offset, setOffset] = useState(0)
  const [formVersion, setFormVersion] = useState(0)
  const [verified, setVerified] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
    const access = embedded ? Promise.resolve({ isAdmin: true })
      : api<{ isAdmin: boolean }>('/api/admin/access', token, undefined, signal)
    access
      .then(({ isAdmin }) => {
        if (!isAdmin) throw new Error('An administrator account is required.')
        setVerified(true)
        const path = '/api/admin/programs' + (offset ? '?offset=' + offset : '')
        return api<Product[]>(path, token, undefined, signal)
      })
      .then((items) => { if (!controller.signal.aborted) setProducts(items) })
      .catch((failure) => { if (!controller.signal.aborted) setError(errorText(failure)) })
    return () => controller.abort()
  }, [token, revision, embedded, offset])

  function changePage(nextOffset: number) {
    edit()
    setProducts(undefined)
    setError('')
    setOffset(nextOffset)
  }

  async function deleteProduct(product: Product) {
    if (busy || !window.confirm(`Delete “${product.name}”?\n\nThis removes it from the store and agent catalogue and disables its referral links. Past sales and commissions will be kept.`)) return
    setBusy(true)
    setDeleting(true)
    setError('')
    setNotice('')
    try {
      await api<void>('/api/admin/programs/' + product.id, token, undefined, undefined, 'DELETE')
      if (selected?.id === product.id) edit()
      setProducts((items) => items?.filter((item) => item.id !== product.id))
      if (offset > 0 && products?.length === 1) changePage(offset - 200)
      else setRevision((value) => value + 1)
      setNotice(`Deleted “${product.name}”.`)
    } catch (failure) {
      setError(errorText(failure))
    } finally {
      setDeleting(false)
      setBusy(false)
    }
  }

  function edit(product?: Product) {
    setSelected(product)
    setFormVersion((previous) => previous + 1)
    setNotice(''); setError('')
  }

  function slugFromName(value: string) {
    return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 120).replace(/-+$/, '')
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    setBusy(true); setError(''); setNotice('')
    try {
      const name = String(values.get('name')).trim()
      const description = String(values.get('description')).trim()
      const typedSlug = String(values.get('slug')).trim()
      const slug = typedSlug || slugFromName(name)
      const payhipProductUrl = String(values.get('payhipProductUrl')).trim()
      const priceMinor = parseHundredths(String(values.get('price')), 'Price')
      if (!name || !description) throw new Error('Enter a product name and description.')
      if (!slug) throw new Error('Enter a product name or slug that uses letters or numbers.')
      const destinationUrl = '/products/' + slug
      const file = values.get('photo')
      let photoId = selected?.photoId ?? null
      if (file instanceof File && file.size > 0) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPEG, PNG, or WebP photo.')
        if (file.size > 2 * 1024 * 1024) throw new Error('Choose a photo of 2 MB or less.')
        const data = new FormData()
        data.set('photo', file)
        photoId = (await api<{ id: string }>('/api/admin/images', token, data)).id
      }
      const product = await api<Product>('/api/admin/programs' + (selected ? '/' + selected.id : ''), token, {
        name,
        description,
        destinationUrl,
        slug,
        payhipProductUrl,
        payhipAutoEligible: values.get('payhipAutoEligible') === 'on',
        priceMinor,
        isActive: values.get('active') === 'on',
        photoId,
      }, undefined, selected ? 'PUT' : 'POST')
      setProducts((previous) => previous?.map((item) => item.id === product.id ? product : item))
      if (!selected && offset > 0) changePage(0)
      else setRevision((previous) => previous + 1)
      setSelected(product)
      setFormVersion((previous) => previous + 1)
      setNotice(product.isActive ? 'Product published.' : 'Draft saved.')
    } catch (failure) { setError(errorText(failure)) }
    finally { setBusy(false) }
  }

  const Layout = embedded ? 'div' : 'main'
  const Subheading = embedded ? 'h3' : 'h2'
  return <Layout className={embedded ? undefined : 'admin'}>
    {!embedded && <header className="page-head"><div><h1>Product admin</h1><p className="subtitle">Manage the products agents can promote.</p></div><a href="/" className="button secondary"><ArrowLeft size={18} /> Workspace</a></header>}
    {error && <div className="alert" role="alert">{error}<button className="button quiet" onClick={() => { setError(''); setRevision(revision + 1) }}>Retry</button></div>}
    {notice && <div className="notice" role="status">{notice}</div>}
    {!verified && !error && <p role="status">Checking admin access…</p>}
    {verified && <div className="admin-grid">
      <section className="panel admin-panel"><div className="admin-list-head"><Subheading>{embedded ? 'Catalogue' : 'Products'}</Subheading><button className="button secondary" onClick={() => edit()} disabled={busy}>New product</button></div>
        {!products && <p role="status" className="empty">Loading products…</p>}
        {products?.length === 0 && <p className="empty">Add your first product.</p>}
        <ul className="admin-list">{products?.map((product) => <li key={product.id}>
          <button className="admin-item" aria-pressed={selected?.id === product.id} disabled={busy} onClick={() => edit(product)}>
            {product.isActive && product.photoUrl ? <img src={product.photoUrl} alt="" width="48" height="48" loading="lazy" /> : <span className="stat-icon"><Box size={19} /></span>}
            <div><strong>{product.name}</strong><small>{money(product.priceMinor, product.currency)} · {product.isActive ? 'Published' : 'Draft'}</small></div>
          </button>
        </li>)}</ul>
        {(offset > 0 || products?.length === 200) && <div className="smart-admin-actions smart-admin-pages">
          <button type="button" className="button secondary" onClick={() => changePage(offset - 200)} disabled={busy || offset === 0}>Previous</button>
          <span>Page {1 + offset / 200}</span>
          <button type="button" className="button secondary" onClick={() => changePage(offset + 200)} disabled={busy || products?.length !== 200}>Next</button>
        </div>}
      </section>
      <section className="panel admin-panel"><Subheading>{selected ? 'Edit product' : 'Add a product'}</Subheading>
        <form className="form" key={formVersion} onSubmit={save}>
          <label>Product name<input name="name" required maxLength={160} defaultValue={selected?.name} /></label>
          <label>Description<textarea name="description" required maxLength={2000} rows={4} defaultValue={selected?.description} /></label>
          <small>The store page address is made for you: /products/ followed by the slug. Leave the slug blank to use the product name.</small>
          <label>Payhip product URL<input name="payhipProductUrl" type="url" required placeholder="https://payhip.com/b/…" maxLength={2048} defaultValue={selected?.payhipProductUrl ?? ''} /></label>
          <label className="checkbox"><input type="checkbox" name="payhipAutoEligible" defaultChecked={selected?.payhipAutoEligible ?? false} />
            Enable automatic affiliate mapping for this product (requires a standard Payhip product URL)</label>
          <div className="form-row">
            <label>Price ({selected?.currency ?? 'GHS'})<input name="price" type="number" required min="0.01" max="10000000000" step="0.01" defaultValue={selected && (selected.priceMinor / 100).toFixed(2)} /></label>
            <label>Product link name (slug)<input name="slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={120} placeholder="Leave blank to use the name" defaultValue={selected?.slug ?? ''} /></label>
          </div>
          <label><span className="label-icon"><ImagePlus size={18} /> Product photo</span>
            {selected?.isActive && selected.photoUrl && <img className="photo-current" src={selected.photoUrl} alt="Current product photo" />}
            <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="photo-format" />
            <small id="photo-format">JPEG, PNG, or WebP, up to 2 MB.</small>
          </label>
          <label className="checkbox"><input type="checkbox" name="active" defaultChecked={selected?.isActive} /> Publish for affiliates</label>
          <button className="button primary" disabled={busy}><Save size={17} />{busy && !deleting ? 'Saving…' : 'Save product'}</button>
          {selected && <button className="button secondary delete-product" type="button" disabled={busy}
            onClick={() => void deleteProduct(selected)}>{deleting ? 'Deleting…' : 'Delete product'}</button>}
        </form>
      </section>
    </div>}
  </Layout>
}

export function parseHundredths(value: string, field: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) throw new Error(field + ' must have at most two decimal places.')
  const [whole, fraction = ''] = value.split('.')
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(result)) throw new Error(field + ' is too large.')
  return result
}




