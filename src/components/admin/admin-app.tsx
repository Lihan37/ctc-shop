'use client';
import { useEffect, useState, useRef } from 'react';
import {
  LayoutDashboard,
  PanelsTopLeft,
  Package,
  Layers,
  Image as ImageIcon,
  Inbox,
  Settings,
  Users,
  ClipboardList,
  Menu,
  X,
  LogOut,
  Plus,
  ChevronUp,
  ChevronDown,
  Trash2,
  Eye,
  Save,
  Globe,
  Search,
} from 'lucide-react';
import { sectionSchema, pageContentSchema, sectionTypes } from '@/lib/validation';
import Link from 'next/link';
import './admin.css';
// Dynamic editor records are validated against shared Zod schemas at every server boundary.
type Row = Record<string, any>;
const nav = [
  ['overview', 'Dashboard', LayoutDashboard],
  ['pages', 'Pages & homepage', PanelsTopLeft],
  ['products', 'Products', Package],
  ['categories', 'Categories', Layers],
  ['gallery', 'Gallery', ImageIcon],
  ['media', 'Media library', ImageIcon],
  ['enquiries', 'Wholesale enquiries', Inbox],
  ['settings', 'Business & site settings', Settings],
  ['users', 'Users & roles', Users],
  ['audit', 'Audit logs', ClipboardList],
] as const;
async function api(resource: string, method = 'GET', data?: unknown, query = '') {
  const r = await fetch('/api/admin/' + resource + query, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  if (r.status === 401) {
    window.location.assign('/admin/login');
    throw new Error('Session expired');
  }
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j;
}
const emptyProduct = {
  name: '',
  slug: '',
  sku: '',
  description: '',
  categoryId: '',
  status: 'DRAFT',
  featured: false,
  priceMode: 'ENQUIRY',
  price: null,
  specifications: {},
  seoTitle: '',
  seoDescription: '',
  images: [],
};
const emptyCategory = {
  name: '',
  slug: '',
  description: '',
  image: '',
  visible: false,
  featured: false,
  sortOrder: 0,
  seoTitle: '',
  seoDescription: '',
};
const emptyGallery = {
  url: '',
  alt: '',
  caption: '',
  category: 'Collections',
  visible: false,
  featured: false,
  sortOrder: 0,
};
function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
function Field({
  label,
  value,
  onChange,
  area = false,
  type = 'text',
  hint,
}: {
  label: string;
  value: any;
  onChange: (v: any) => void;
  area?: boolean;
  type?: string;
  hint?: string;
}) {
  return (
    <label>
      {label}
      {area ? (
        <textarea
          aria-label={label}
          rows={4}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          aria-label={label}
          type={type}
          value={value ?? ''}
          onChange={(e) =>
            onChange(
              type === 'number'
                ? e.target.value === ''
                  ? null
                  : Number(e.target.value)
                : e.target.value,
            )
          }
        />
      )}{' '}
      {hint && <small>{hint}</small>}
    </label>
  );
}
function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="toggle-field">
      <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { label: string; value: string }[];
}) {
  return (
    <label>
      {label}
      <select aria-label={label} value={value || ''} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
function ImageField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [assets, setAssets] = useState<Row[] | null>(null);
  const [query, setQuery] = useState('');
  const [err, setErr] = useState('');
  async function browse() {
    try {
      setAssets(await api('media', 'GET', undefined, '?q=' + encodeURIComponent(query)));
    } catch (e) {
      setErr(String(e));
    }
  }
  return (
    <div className="image-field">
      <Field
        label={label}
        value={value}
        onChange={onChange}
        hint="Choose a media asset, Cloudinary URL or configured image host."
      />
      {value && <img src={value} alt="Selected image preview" />}
      <button type="button" className="admin-button" onClick={browse}>
        Choose from library
      </button>
      {assets && (
        <div className="media-picker">
          <div className="inline-fields">
            <input
              aria-label="Search media"
              placeholder="Search library"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="button" className="admin-button" onClick={browse}>
              Search
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label="Close media picker"
              onClick={() => setAssets(null)}
            >
              <X size={18} />
            </button>
          </div>
          <div className="media-picker-grid">
            {assets.map((a) => (
              <button
                type="button"
                key={a.id}
                onClick={() => {
                  onChange(a.url);
                  setAssets(null);
                }}
              >
                <img src={a.url} alt={a.alt} />
                <span>{a.alt}</span>
              </button>
            ))}
          </div>
          {!assets.length && <p>No matching images. Upload images in Media library.</p>}
        </div>
      )}
      {err && <p role="alert">{err}</p>}
    </div>
  );
}
function MoveButtons({
  index,
  length,
  onMove,
  onDelete,
}: {
  index: number;
  length: number;
  onMove: (to: number) => void;
  onDelete: () => void;
}) {
  return (
    <div className="move-buttons">
      <button
        type="button"
        className="icon-button"
        aria-label="Move up"
        disabled={index === 0}
        onClick={() => onMove(index - 1)}
      >
        <ChevronUp size={16} />
      </button>
      <button
        type="button"
        className="icon-button"
        aria-label="Move down"
        disabled={index === length - 1}
        onClick={() => onMove(index + 1)}
      >
        <ChevronDown size={16} />
      </button>
      <button type="button" className="icon-button" aria-label="Remove item" onClick={onDelete}>
        <Trash2 size={16} />
      </button>
    </div>
  );
}
function move<T>(arr: T[], from: number, to: number) {
  const copy = [...arr];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}
export function AdminApp({ user }: { user: { id: string; name: string; role: string } }) {
  const [area, setArea] = useState('overview');
  const [data, setData] = useState<any>(null);
  const [editing, setEditing] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [mobile, setMobile] = useState(false);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [categories, setCategories] = useState<Row[]>([]);
  const loadSequence = useRef(0);
  async function load() {
    const sequence = ++loadSequence.current;
    setBusy(true);
    setError('');
    try {
      const query = '?' + new URLSearchParams({ q, page: String(page), status }).toString();
      const response = await api(area, 'GET', undefined, query);
      if (sequence !== loadSequence.current) return;
      setData(response);
      if (area === 'products') setCategories(await api('categories'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load');
    } finally {
      if (sequence === loadSequence.current) setBusy(false);
    }
  }
  useEffect(() => {
    setEditing(null);
    setData(null);
    void load();
  }, [area, page, status]);
  async function save(value: Row, publish = false) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const saved = await api(area, value.id ? 'PATCH' : 'POST', {
        ...value,
        ...(area === 'pages' ? { publish } : {}),
      });
      setMessage(publish ? 'Changes published. The public website is updated.' : 'Changes saved.');
      if (area === 'pages') setEditing({ ...saved });
      else if (area === 'settings') setEditing(null);
      else if (area === 'enquiries')
        setEditing(await api('enquiries', 'GET', undefined, '?id=' + saved.id));
      else setEditing(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save');
    } finally {
      setBusy(false);
    }
  }
  async function remove(row: Row) {
    if (
      !window.confirm(
        area === 'products'
          ? 'Archive this product? It will be removed from the public catalogue.'
          : 'Delete this item? Referenced media and categories are protected.',
      )
    )
      return;
    try {
      await api(area, 'DELETE', { id: row.id });
      setEditing(null);
      setMessage('Item removed.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to delete');
    }
  }
  function switchArea(next: string) {
    loadSequence.current++;
    setData(null);
    setEditing(null);
    setArea(next);
    setQ('');
    setPage(1);
    setStatus('');
    setMessage('');
    setError('');
    setMobile(false);
  }
  function add() {
    setEditing(
      area === 'products'
        ? { ...emptyProduct, images: [], specifications: {}, categoryId: categories[0]?.id || '' }
        : area === 'categories'
          ? { ...emptyCategory }
          : area === 'gallery'
            ? { ...emptyGallery }
            : area === 'users'
              ? { name: '', email: '', password: '', role: 'EDITOR', active: true }
              : area === 'pages'
                ? {
                    title: 'New page',
                    slug: 'new-page',
                    status: 'DRAFT',
                    draft: pageContentSchema.parse({ sections: [] }),
                  }
                : null,
    );
    setMessage('');
  }
  return (
    <div className="admin-shell">
      <aside className={'admin-sidebar ' + (mobile ? 'is-open' : '')}>
        <Link href="/admin" className="admin-brand">
          CTC<span>WEBSITE ADMINISTRATION</span>
        </Link>
        <button
          className="sidebar-close icon-button"
          aria-label="Close sidebar"
          onClick={() => setMobile(false)}
        >
          <X />
        </button>
        <nav aria-label="Administration">
          {nav
            .filter(
              ([key]) => user.role === 'ADMIN' || !['settings', 'users', 'audit'].includes(key),
            )
            .map(([key, label, Icon]) => (
              <button
                className={area === key ? 'selected' : ''}
                key={key}
                onClick={() => switchArea(key)}
              >
                <Icon size={18} />
                {label}
                {key === 'enquiries' && data?.pending > 0 && <span>{data.pending}</span>}
              </button>
            ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <a href="/" target="_blank" rel="noreferrer">
            <Globe size={17} />
            View website
          </a>
          <p>
            {user.name}
            <span>{user.role.toLowerCase()}</span>
          </p>
          <button
            onClick={async () => {
              await fetch('/api/auth/logout', { method: 'POST' });
              window.location.assign('/admin/login');
            }}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <button
            className="admin-mobile-toggle icon-button"
            aria-label="Open administration menu"
            onClick={() => setMobile(true)}
          >
            <Menu />
          </button>
          <span>Central Trading Corporation</span>
          <span className="role-badge">{user.role === 'ADMIN' ? 'Administrator' : 'Editor'}</span>
        </header>
        <div className="admin-content">
          <div className="admin-title">
            <div>
              <p className="eyebrow">YOUR BUSINESS, ORGANIZED</p>
              <h1>{nav.find(([k]) => k === area)?.[1]}</h1>
            </div>
            {['pages', 'products', 'categories', 'gallery', 'users'].includes(area) && !editing && (
              <button className="button dark" onClick={add}>
                <Plus size={17} />
                Add{' '}
                {area === 'categories'
                  ? 'category'
                  : area === 'gallery'
                    ? 'image'
                    : area === 'pages'
                      ? 'page'
                      : area === 'users'
                        ? 'user'
                        : 'product'}
              </button>
            )}
          </div>
          {message && (
            <div className="admin-notice" role="status">
              {message}
            </div>
          )}
          {error && (
            <div className="feedback error" role="alert">
              {error}
            </div>
          )}
          {busy && !data && <p role="status">Loading…</p>}
          {editing ? (
            <>
              <div className="editor-toolbar">
                <button className="admin-button" onClick={() => setEditing(null)}>
                  Back to list
                </button>
                {area === 'pages' && editing.id && (
                  <a
                    className="admin-button"
                    href={'/admin/preview/' + editing.slug}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Eye size={15} />
                    Preview saved draft
                  </a>
                )}
                <div className="editor-save-buttons">
                  <button
                    className="admin-button primary"
                    disabled={busy}
                    onClick={() => save(editing)}
                  >
                    <Save size={15} />
                    {area === 'pages' ? 'Save draft' : 'Save changes'}
                  </button>
                  {area === 'pages' && (
                    <button
                      className="admin-button publish"
                      disabled={busy}
                      onClick={() => save(editing, true)}
                    >
                      <Globe size={15} />
                      Publish page
                    </button>
                  )}
                </div>
              </div>
              <div className="editor-panel">
                {area === 'pages' ? (
                  <PageEditor value={editing} onChange={setEditing} />
                ) : area === 'products' ? (
                  <ProductEditor value={editing} onChange={setEditing} categories={categories} />
                ) : area === 'categories' ? (
                  <CategoryEditor value={editing} onChange={setEditing} />
                ) : area === 'gallery' ? (
                  <GalleryEditor value={editing} onChange={setEditing} />
                ) : area === 'users' ? (
                  <UserEditor value={editing} onChange={setEditing} />
                ) : area === 'enquiries' ? (
                  <EnquiryEditor value={editing} onChange={setEditing} />
                ) : null}
              </div>
            </>
          ) : (
            <>
              {area === 'overview' && data && <Overview data={data} onArea={switchArea} />}
              {area === 'settings' && data && (
                <SettingsEditor value={data} onSave={save} busy={busy} />
              )}
              {area === 'media' && (
                <MediaManager
                  data={data || []}
                  reload={load}
                  page={page}
                  onPage={setPage}
                  onError={setError}
                  onRemove={remove}
                />
              )}
              {[
                'pages',
                'products',
                'categories',
                'gallery',
                'users',
                'enquiries',
                'audit',
              ].includes(area) &&
                data && (
                  <>
                    <div className="admin-list-tools">
                      {['products', 'enquiries'].includes(area) && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            setPage(1);
                            void load();
                          }}
                          className="admin-search"
                        >
                          <Search size={17} />
                          <input
                            aria-label="Search records"
                            placeholder="Search records…"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                          />
                          <button className="admin-button">Search</button>
                        </form>
                      )}
                      {area === 'enquiries' && (
                        <>
                          <select
                            aria-label="Filter enquiry status"
                            value={status}
                            onChange={(e) => {
                              setStatus(e.target.value);
                              setPage(1);
                            }}
                          >
                            <option value="">All statuses</option>
                            {['NEW', 'CONTACTED', 'FOLLOW_UP', 'CLOSED'].map((s) => (
                              <option value={s} key={s}>
                                {s.replace('_', ' ')}
                              </option>
                            ))}
                          </select>
                          <a
                            className="admin-button"
                            href={
                              '/api/admin/enquiries?export=csv&' +
                              new URLSearchParams({ q, status })
                            }
                          >
                            Export CSV
                          </a>
                        </>
                      )}
                    </div>
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            {(area === 'enquiries'
                              ? ['Enquiry', 'Interest', 'Status', 'Submitted', '']
                              : area === 'audit'
                                ? ['Action', 'Resource', 'Record', 'Date']
                                : ['Name', 'Details', 'Status', '']
                            ).map((h, i) => (
                              <th key={i}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {(area === 'enquiries' ? data.rows : data).map((r: Row) =>
                            area === 'audit' ? (
                              <tr key={r.id}>
                                <td>{r.action}</td>
                                <td>{r.entity}</td>
                                <td className="mono">{r.entityId}</td>
                                <td>{new Date(r.createdAt).toLocaleString()}</td>
                              </tr>
                            ) : area === 'enquiries' ? (
                              <tr key={r.id}>
                                <td>
                                  <strong>{r.name}</strong>
                                  <small>{r.company}</small>
                                </td>
                                <td>{r.interest}</td>
                                <td>
                                  <span className={'status-badge ' + r.status.toLowerCase()}>
                                    {r.status.replace('_', ' ')}
                                    {!r.read ? ' · unread' : ''}
                                  </span>
                                </td>
                                <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                                <td>
                                  <button
                                    className="admin-button"
                                    onClick={async () => {
                                      setEditing(
                                        await api('enquiries', 'GET', undefined, '?id=' + r.id),
                                      );
                                    }}
                                  >
                                    Open
                                  </button>
                                </td>
                              </tr>
                            ) : (
                              <tr key={r.id}>
                                <td>
                                  {r.url && (
                                    <img className="table-thumbnail" src={r.url} alt={r.alt} />
                                  )}
                                  <strong>{r.title || r.name || r.caption || r.alt}</strong>
                                  <small>{r.slug || r.email || r.category}</small>
                                </td>
                                <td>
                                  {area === 'pages'
                                    ? 'Structured page · ' + r.draft.sections.length + ' sections'
                                    : area === 'products'
                                      ? r.category?.name
                                      : area === 'categories'
                                        ? 'Order: ' + r.sortOrder
                                        : area === 'users'
                                          ? r.role
                                          : r.alt}
                                </td>
                                <td>
                                  <span
                                    className={'status-badge ' + (r.status || '').toLowerCase()}
                                  >
                                    {r.status ||
                                      ('active' in r
                                        ? r.active
                                          ? 'Active'
                                          : 'Inactive'
                                        : r.visible
                                          ? 'Visible'
                                          : 'Hidden')}
                                  </span>
                                </td>
                                <td className="table-actions">
                                  <button
                                    className="admin-button"
                                    onClick={() =>
                                      setEditing(
                                        structuredClone({
                                          ...r,
                                          ...(area === 'products'
                                            ? { price: r.price === null ? null : Number(r.price) }
                                            : {}),
                                        }),
                                      )
                                    }
                                  >
                                    Edit
                                  </button>
                                  {['products', 'categories', 'gallery'].includes(area) && (
                                    <button
                                      className="icon-button"
                                      aria-label={
                                        area === 'products' ? 'Archive product' : 'Delete item'
                                      }
                                      onClick={() => remove(r)}
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ),
                          )}
                        </tbody>
                      </table>
                      {(area === 'enquiries' ? data.rows : data).length === 0 && (
                        <div className="empty-state">No records found.</div>
                      )}
                    </div>
                    {['products', 'enquiries', 'audit'].includes(area) && (
                      <div className="admin-pagination">
                        <button
                          className="admin-button"
                          disabled={page <= 1}
                          onClick={() => setPage(page - 1)}
                        >
                          Previous
                        </button>
                        <span>Page {page}</span>
                        <button
                          className="admin-button"
                          disabled={(area === 'enquiries' ? data.rows : data).length < 30}
                          onClick={() => setPage(page + 1)}
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </>
                )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
function Overview({ data: d, onArea }: { data: Row; onArea: (s: string) => void }) {
  return (
    <>
      <div className="metric-grid">
        {[
          ['Total products', d.products, 'products'],
          ['Published products', d.published, 'products'],
          ['Categories', d.categories, 'categories'],
          ['New enquiries', d.pending, 'enquiries'],
        ].map(([label, count, area]) => (
          <button key={label} onClick={() => onArea(area)}>
            <span>{label}</span>
            <strong>{count}</strong>
            <small>View {area}</small>
          </button>
        ))}
      </div>
      <div className="overview-columns">
        <section className="admin-card">
          <h2>Recent enquiries</h2>
          {d.recent.map((r: Row) => (
            <div className="overview-row" key={r.id}>
              <div>
                <strong>{r.name}</strong>
                <p>
                  {r.company} · {r.interest}
                </p>
              </div>
              <span className="status-badge">{r.status}</span>
            </div>
          ))}
          {!d.recent.length && <p className="empty-state">New enquiries will appear here.</p>}
          <button className="admin-button" onClick={() => onArea('enquiries')}>
            Open inbox
          </button>
        </section>
        <section className="admin-card">
          <h2>Content updates</h2>
          {d.updates.map((r: Row) => (
            <div className="overview-row" key={r.title}>
              <div>
                <strong>{r.title}</strong>
                <p>{new Date(r.updatedAt).toLocaleString()}</p>
              </div>
              <span className="status-badge">{r.status}</span>
            </div>
          ))}
          <button className="admin-button" onClick={() => onArea('pages')}>
            Manage pages
          </button>
        </section>
      </div>
      <div className="admin-card launch-note">
        <h2>Launch preparation</h2>
        <p>
          Upload the original CTC logo, confirm business contact details, replace reference
          photography, add real products and review your privacy notice before public deployment.
        </p>
      </div>
    </>
  );
}
function PageEditor({ value: v, onChange }: { value: Row; onChange: (v: Row) => void }) {
  const c = pageContentSchema.parse(v.draft);
  const set = (key: string, val: any) => onChange({ ...v, draft: { ...c, [key]: val } });
  return (
    <>
      <div className="editor-grid">
        <Field label="Page name" value={v.title} onChange={(title) => onChange({ ...v, title })} />
        <Field label="Page slug" value={v.slug} onChange={(slug) => onChange({ ...v, slug })} />
        <Field
          label="Page hero title"
          value={c.heroTitle}
          onChange={(t) => set('heroTitle', t)}
          area
        />
        <Field label="Page subtitle" value={c.subtitle} onChange={(t) => set('subtitle', t)} area />
      </div>
      <ImageField
        label="Page banner"
        value={c.bannerImage}
        onChange={(t) => set('bannerImage', t)}
      />
      {['products', 'contact'].includes(v.slug) && (
        <details className="editor-details">
          <summary>Page template content</summary>
          <div className="editor-grid">
            {Object.entries(c.template).map(([key, value]) => (
              <Field
                key={key}
                label={key.replace(/([A-Z])/g, ' $1')}
                value={value}
                onChange={(x) => set('template', { ...c.template, [key]: x })}
                area
              />
            ))}
          </div>
        </details>
      )}
      <details className="editor-details">
        <summary>SEO & social sharing</summary>
        <div className="editor-grid">
          <Field label="SEO title" value={c.seoTitle} onChange={(t) => set('seoTitle', t)} />
          <Field
            label="Meta description"
            value={c.seoDescription}
            onChange={(t) => set('seoDescription', t)}
            area
          />
        </div>
        <ImageField
          label="Social sharing image"
          value={c.socialImage}
          onChange={(t) => set('socialImage', t)}
        />
      </details>
      <div className="section-builder-heading">
        <h2>Page sections</h2>
        <span>{c.sections.length} sections</span>
      </div>
      <p className="editor-hint">
        Save a draft to preview. Publish to update the public page. Use the controls to reorder or
        hide sections.
      </p>
      {c.sections.map((section: Row, i: number) => (
        <SectionEditor
          key={section.id}
          section={section}
          index={i}
          length={c.sections.length}
          onChange={(s) =>
            set(
              'sections',
              c.sections.map((x: Row, j: number) => (j === i ? s : x)),
            )
          }
          onMove={(to) => set('sections', move(c.sections, i, to))}
          onDelete={() =>
            set(
              'sections',
              c.sections.filter((_: unknown, j: number) => j !== i),
            )
          }
        />
      ))}
      <div className="add-section">
        <select aria-label="New section type" id="new-section-type">
          {sectionTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="admin-button"
          onClick={() => {
            const type = (document.getElementById('new-section-type') as HTMLSelectElement).value;
            set('sections', [
              ...c.sections,
              sectionSchema.parse({ id: crypto.randomUUID(), type, title: 'New section' }),
            ]);
          }}
        >
          <Plus size={16} />
          Add section
        </button>
      </div>
      <div className="editor-danger-zone">
        <Toggle
          label="Archive this page on next save"
          value={v.archive || false}
          onChange={(archive) => onChange({ ...v, archive })}
        />
      </div>
    </>
  );
}
function SectionEditor({
  section: s,
  index,
  length,
  onChange,
  onMove,
  onDelete,
}: {
  section: Row;
  index: number;
  length: number;
  onChange: (v: Row) => void;
  onMove: (n: number) => void;
  onDelete: () => void;
}) {
  const set = (k: string, v: any) => onChange({ ...s, [k]: v });
  const [choices, setChoices] = useState<Row[] | null>(null);
  return (
    <details className="section-editor">
      <summary>
        <span className="section-type">{s.type}</span>
        <strong>{s.title || 'Untitled section'}</strong>
        <span>{s.visible ? 'Visible' : 'Hidden'}</span>
      </summary>
      <div className="section-editor-body">
        <div className="section-controls">
          <Toggle label="Section visible" value={s.visible} onChange={(v) => set('visible', v)} />
          <MoveButtons index={index} length={length} onMove={onMove} onDelete={onDelete} />
        </div>
        <div className="editor-grid">
          <Field label="Eyebrow / overline" value={s.eyebrow} onChange={(v) => set('eyebrow', v)} />
          <Field label="Heading" value={s.title} onChange={(v) => set('title', v)} area />
          <div className="full-field">
            <Field
              label="Description / body"
              value={s.body}
              onChange={(v) => set('body', v)}
              area
            />
          </div>
        </div>
        <div className="editor-grid">
          <Field label="Image alt text" value={s.imageAlt} onChange={(v) => set('imageAlt', v)} />
          <Field
            label="Caption / photography note"
            value={s.caption}
            onChange={(v) => set('caption', v)}
          />
        </div>
        {s.type === 'products' && (
          <details className="editor-details">
            <summary>Empty catalogue message</summary>
            <div className="editor-grid">
              {['emptyTitle', 'emptyBody', 'emptyButton', 'emptyHref'].map((key) => (
                <Field
                  key={key}
                  label={key.replace(/([A-Z])/g, ' $1')}
                  value={s[key]}
                  onChange={(v) => set(key, v)}
                />
              ))}
            </div>
          </details>
        )}
        {['hero', 'textImage', 'banner'].includes(s.type) && (
          <ImageField label="Section image" value={s.image} onChange={(v) => set('image', v)} />
        )}{' '}
        {s.type === 'hero' && (
          <>
            <ImageField
              label="Mobile hero image"
              value={s.mobileImage}
              onChange={(v) => set('mobileImage', v)}
            />
            <div className="editor-grid">
              <Select
                label="Text alignment"
                value={s.alignment}
                onChange={(v) => set('alignment', v)}
                options={['left', 'center', 'right'].map((x) => ({ label: x, value: x }))}
              />
              <Select
                label="Image alignment"
                value={s.imagePosition}
                onChange={(v) => set('imagePosition', v)}
                options={['left', 'center', 'right'].map((x) => ({ label: x, value: x }))}
              />
              <label>
                Overlay darkness: {s.overlay}
                <input
                  type="range"
                  min="0"
                  max="0.85"
                  step="0.05"
                  value={s.overlay}
                  onChange={(e) => set('overlay', Number(e.target.value))}
                />
              </label>
            </div>
          </>
        )}
        <div className="editor-grid">
          <Field label="Button label" value={s.button} onChange={(v) => set('button', v)} />
          <Field label="Button link" value={s.href} onChange={(v) => set('href', v)} />
          {s.type === 'hero' && (
            <>
              <Field
                label="Secondary button label"
                value={s.secondaryButton}
                onChange={(v) => set('secondaryButton', v)}
              />
              <Field
                label="Secondary button link"
                value={s.secondaryHref}
                onChange={(v) => set('secondaryHref', v)}
              />
            </>
          )}
        </div>
        {s.type === 'team' && (
          <div className="nested-editor">
            <h3>Leadership, departments & shops</h3>
            {(s.teamGroups || []).map((group: Row, i: number) => {
              const update = (key: string, value: unknown) =>
                set(
                  'teamGroups',
                  s.teamGroups.map((g: Row, j: number) => (j === i ? { ...g, [key]: value } : g)),
                );
              return (
                <div className="nested-item" key={i}>
                  <Field
                    label="Group name"
                    value={group.title}
                    onChange={(v) => update('title', v)}
                  />
                  <Select
                    label="Group type"
                    value={group.kind}
                    options={['leadership', 'department', 'shop'].map((value) => ({
                      value,
                      label: value,
                    }))}
                    onChange={(v) => update('kind', v)}
                  />
                  {group.members.map((member: Row, m: number) => {
                    const editMember = (key: string, value: unknown) =>
                      update(
                        'members',
                        group.members.map((p: Row, n: number) =>
                          n === m ? { ...p, [key]: value } : p,
                        ),
                      );
                    return (
                      <div className="nested-item" key={m}>
                        <Field
                          label="Member name"
                          value={member.name}
                          onChange={(v) => editMember('name', v)}
                        />
                        <Field
                          label="Role / designation"
                          value={member.role}
                          onChange={(v) => editMember('role', v)}
                        />
                        <Select
                          label="Reporting level"
                          value={String(member.level)}
                          options={[0, 1, 2].map((value) => ({
                            value: String(value),
                            label: [
                              'Team lead',
                              'Reports to team lead',
                              'Reports to senior in-charge',
                            ][value],
                          }))}
                          onChange={(v) => editMember('level', Number(v))}
                        />
                        <MoveButtons
                          index={m}
                          length={group.members.length}
                          onMove={(to) => update('members', move(group.members, m, to))}
                          onDelete={() =>
                            update(
                              'members',
                              group.members.filter((_: unknown, n: number) => n !== m),
                            )
                          }
                        />
                      </div>
                    );
                  })}
                  <button
                    className="admin-button"
                    type="button"
                    onClick={() =>
                      update('members', [
                        ...group.members,
                        { name: 'New team member', role: '', level: 0 },
                      ])
                    }
                  >
                    <Plus size={15} /> Add member
                  </button>
                  <MoveButtons
                    index={i}
                    length={s.teamGroups.length}
                    onMove={(to) => set('teamGroups', move(s.teamGroups, i, to))}
                    onDelete={() =>
                      set(
                        'teamGroups',
                        s.teamGroups.filter((_: unknown, j: number) => j !== i),
                      )
                    }
                  />
                </div>
              );
            })}
            <button
              className="admin-button"
              type="button"
              onClick={() =>
                set('teamGroups', [
                  ...(s.teamGroups || []),
                  { title: 'New department', kind: 'department', members: [] },
                ])
              }
            >
              <Plus size={15} /> Add group
            </button>
          </div>
        )}
        {['features', 'faq'].includes(s.type) && (
          <div className="nested-editor">
            <h3>{s.type === 'faq' ? 'Questions & answers' : 'Value cards'}</h3>
            {s.items.map((item: Row, i: number) => (
              <div className="nested-item" key={i}>
                <Field
                  label="Title"
                  value={item.title}
                  onChange={(v) =>
                    set(
                      'items',
                      s.items.map((x: Row, j: number) => (j === i ? { ...x, title: v } : x)),
                    )
                  }
                />
                <Field
                  label="Body"
                  value={item.body}
                  onChange={(v) =>
                    set(
                      'items',
                      s.items.map((x: Row, j: number) => (j === i ? { ...x, body: v } : x)),
                    )
                  }
                  area
                />
                <Select
                  label="Icon"
                  value={item.icon}
                  onChange={(v) =>
                    set(
                      'items',
                      s.items.map((x: Row, j: number) => (j === i ? { ...x, icon: v } : x)),
                    )
                  }
                  options={['package', 'layers', 'message', 'globe'].map((x) => ({
                    label: x,
                    value: x,
                  }))}
                />
                <MoveButtons
                  index={i}
                  length={s.items.length}
                  onMove={(to) => set('items', move(s.items, i, to))}
                  onDelete={() =>
                    set(
                      'items',
                      s.items.filter((_: unknown, j: number) => j !== i),
                    )
                  }
                />
              </div>
            ))}
            <button
              type="button"
              className="admin-button"
              onClick={() => set('items', [...s.items, { title: '', body: '', icon: 'package' }])}
            >
              <Plus size={15} />
              Add item
            </button>
          </div>
        )}
        {['products', 'categories', 'gallery'].includes(s.type) && (
          <div className="selection-editor">
            <p>Choose records, or leave empty to use the default featured selection.</p>
            <button
              className="admin-button"
              type="button"
              onClick={async () => setChoices(await api(s.type))}
            >
              Choose {s.type}
            </button>
            {choices && (
              <div>
                {choices.map((r) => (
                  <Toggle
                    key={r.id}
                    label={r.name || r.caption || r.alt}
                    value={s.selectedIds.includes(r.id)}
                    onChange={(enabled) =>
                      set(
                        'selectedIds',
                        enabled
                          ? [...s.selectedIds, r.id]
                          : s.selectedIds.filter((id: string) => id !== r.id),
                      )
                    }
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </details>
  );
}
function ProductEditor({
  value: v,
  onChange,
  categories,
}: {
  value: Row;
  onChange: (v: Row) => void;
  categories: Row[];
}) {
  const set = (k: string, x: any) => onChange({ ...v, [k]: x });
  return (
    <>
      <div className="editor-grid">
        <Field
          label="Product name"
          value={v.name}
          onChange={(name) => onChange({ ...v, name, ...(!v.id ? { slug: slugify(name) } : {}) })}
        />
        <Field label="Slug" value={v.slug} onChange={(x) => set('slug', x)} />
        <Field label="SKU / product code" value={v.sku} onChange={(x) => set('sku', x)} />
        <Select
          label="Category"
          value={v.categoryId}
          onChange={(x) => set('categoryId', x)}
          options={[
            { label: 'Choose category', value: '' },
            ...categories.map((c) => ({ label: c.name, value: c.id })),
          ]}
        />
        <Select
          label="Status"
          value={v.status}
          onChange={(x) => set('status', x)}
          options={['DRAFT', 'PUBLISHED', 'ARCHIVED'].map((x) => ({ value: x, label: x }))}
        />
        <Toggle label="Featured product" value={v.featured} onChange={(x) => set('featured', x)} />
        <div className="full-field">
          <Field
            label="Description"
            value={v.description}
            onChange={(x) => set('description', x)}
            area
          />
        </div>
        <Select
          label="Price display"
          value={v.priceMode}
          onChange={(x) => set('priceMode', x)}
          options={[
            { value: 'ENQUIRY', label: 'Price on enquiry' },
            { value: 'HIDDEN', label: 'Hide price' },
            { value: 'SHOW', label: 'Show price (BDT)' },
          ]}
        />
        <Field
          label="Price in BDT (optional)"
          value={v.price}
          type="number"
          onChange={(x) => set('price', x)}
        />
      </div>
      <h3 className="editor-subheading">Product photography</h3>
      {v.images.map((im: Row, i: number) => (
        <div className="nested-item" key={i}>
          <ImageField
            label={'Photo ' + (i + 1)}
            value={im.url}
            onChange={(x) =>
              set(
                'images',
                v.images.map((a: Row, j: number) => (i === j ? { ...a, url: x } : a)),
              )
            }
          />
          <Field
            label="Image alt text"
            value={im.alt}
            onChange={(x) =>
              set(
                'images',
                v.images.map((a: Row, j: number) => (i === j ? { ...a, alt: x } : a)),
              )
            }
          />
          <MoveButtons
            index={i}
            length={v.images.length}
            onMove={(to) => set('images', move(v.images, i, to))}
            onDelete={() =>
              set(
                'images',
                v.images.filter((_: unknown, j: number) => j !== i),
              )
            }
          />
        </div>
      ))}
      <button
        className="admin-button"
        onClick={() => set('images', [...v.images, { url: '', alt: '' }])}
      >
        <Plus size={15} />
        Add photograph
      </button>
      <h3 className="editor-subheading">Specifications</h3>
      <KeyValues value={v.specifications} onChange={(x) => set('specifications', x)} />
      <div className="editor-grid">
        <Field label="SEO title" value={v.seoTitle} onChange={(x) => set('seoTitle', x)} />
        <Field
          label="Meta description"
          value={v.seoDescription}
          onChange={(x) => set('seoDescription', x)}
          area
        />
      </div>
    </>
  );
}
function KeyValues({ value, onChange }: { value: Row; onChange: (v: Row) => void }) {
  const entries = Object.entries(value);
  return (
    <div className="key-values">
      {entries.map(([k, v], i) => (
        <div className="inline-fields" key={i}>
          <input
            aria-label="Specification name"
            value={k}
            onChange={(e) =>
              onChange(
                Object.fromEntries(
                  entries.map(([key, val], j) => [i === j ? e.target.value : key, val]),
                ),
              )
            }
          />
          <input
            aria-label="Specification value"
            value={v}
            onChange={(e) => onChange({ ...value, [k]: e.target.value })}
          />
          <button
            className="icon-button"
            aria-label="Remove specification"
            onClick={() => onChange(Object.fromEntries(entries.filter((_, j) => j !== i)))}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button
        className="admin-button"
        onClick={() => onChange({ ...value, ['Specification ' + (entries.length + 1)]: '' })}
      >
        <Plus size={15} />
        Add specification
      </button>
    </div>
  );
}
function CategoryEditor({ value: v, onChange }: { value: Row; onChange: (v: Row) => void }) {
  const set = (k: string, x: any) => onChange({ ...v, [k]: x });
  return (
    <>
      <div className="editor-grid">
        <Field
          label="Category name"
          value={v.name}
          onChange={(name) => onChange({ ...v, name, ...(!v.id ? { slug: slugify(name) } : {}) })}
        />
        <Field label="Slug" value={v.slug} onChange={(x) => set('slug', x)} />
        <Field
          label="Description"
          value={v.description}
          onChange={(x) => set('description', x)}
          area
        />
        <Field
          label="Display order"
          value={v.sortOrder}
          type="number"
          onChange={(x) => set('sortOrder', x)}
        />
        <Toggle label="Visible on website" value={v.visible} onChange={(x) => set('visible', x)} />
        <Toggle label="Featured category" value={v.featured} onChange={(x) => set('featured', x)} />
      </div>
      <ImageField label="Category cover image" value={v.image} onChange={(x) => set('image', x)} />
      <div className="editor-grid">
        <Field label="SEO title" value={v.seoTitle} onChange={(x) => set('seoTitle', x)} />
        <Field
          label="Meta description"
          value={v.seoDescription}
          onChange={(x) => set('seoDescription', x)}
          area
        />
      </div>
    </>
  );
}
function GalleryEditor({ value: v, onChange }: { value: Row; onChange: (v: Row) => void }) {
  const set = (k: string, x: any) => onChange({ ...v, [k]: x });
  return (
    <>
      <ImageField label="Gallery photograph" value={v.url} onChange={(x) => set('url', x)} />
      <div className="editor-grid">
        {['alt', 'caption', 'category'].map((k) => (
          <Field
            key={k}
            label={k === 'alt' ? 'Image alt text' : k[0].toUpperCase() + k.slice(1)}
            value={v[k]}
            onChange={(x) => set(k, x)}
          />
        ))}
        <Field
          label="Display order"
          value={v.sortOrder}
          type="number"
          onChange={(x) => set('sortOrder', x)}
        />
        <Toggle label="Visible on website" value={v.visible} onChange={(x) => set('visible', x)} />
        <Toggle
          label="Featured in page previews"
          value={v.featured}
          onChange={(x) => set('featured', x)}
        />
      </div>
    </>
  );
}
function UserEditor({ value: v, onChange }: { value: Row; onChange: (v: Row) => void }) {
  const set = (k: string, x: any) => onChange({ ...v, [k]: x });
  return (
    <div className="editor-grid">
      <Field label="Name" value={v.name} onChange={(x) => set('name', x)} />
      <Field label="Email" value={v.email} type="email" onChange={(x) => set('email', x)} />
      <Field
        label={v.id ? 'New password (leave blank to retain)' : 'Password (14 characters minimum)'}
        value={v.password || ''}
        type="password"
        onChange={(x) => set('password', x || undefined)}
      />
      <Select
        label="Role"
        value={v.role}
        onChange={(x) => set('role', x)}
        options={[
          { label: 'Administrator — all permissions', value: 'ADMIN' },
          { label: 'Editor — content, media and enquiries', value: 'EDITOR' },
        ]}
      />
      <Toggle label="Account active" value={v.active} onChange={(x) => set('active', x)} />
      <p className="editor-hint">
        Saving an existing account revokes its active sessions. Public registration is unavailable.
      </p>
    </div>
  );
}
function EnquiryEditor({ value: v, onChange }: { value: Row; onChange: (v: Row) => void }) {
  return (
    <div className="enquiry-detail">
      <h2>{v.name}</h2>
      <dl>
        {[
          ['Business', v.company],
          ['Phone', v.phone],
          ['Email', v.email || 'Not supplied'],
          ['Interest', v.interest],
          ['Quantity', v.quantity || 'Not supplied'],
          ['Submitted', new Date(v.createdAt).toLocaleString()],
          ['Message', v.message],
        ].map(([k, x]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{x}</dd>
          </div>
        ))}
      </dl>
      <div className="editor-grid">
        <Select
          label="Enquiry status"
          value={v.status}
          onChange={(status) => onChange({ ...v, status })}
          options={['NEW', 'CONTACTED', 'FOLLOW_UP', 'CLOSED'].map((x) => ({
            label: x.replace('_', ' '),
            value: x,
          }))}
        />
        <Toggle label="Mark as read" value={v.read} onChange={(read) => onChange({ ...v, read })} />
      </div>
      <Field
        label="Add an internal note"
        value={v.note || ''}
        onChange={(note) => onChange({ ...v, note })}
        area
      />
      <p className="editor-hint">Internal notes are visible only to authorized staff.</p>
      <h3 className="editor-subheading">Internal notes</h3>
      {v.notes?.map((n: Row) => (
        <article className="enquiry-note" key={n.id}>
          <p>{n.body}</p>
          <small>
            {n.author.name} · {new Date(n.createdAt).toLocaleString()}
          </small>
        </article>
      ))}
    </div>
  );
}
function LinkList({
  value,
  onChange,
  label,
}: {
  value: Row[];
  onChange: (v: Row[]) => void;
  label: string;
}) {
  return (
    <div>
      <h3 className="editor-subheading">{label}</h3>
      {value.map((l, i) => (
        <div className="link-list-item" key={i}>
          <Field
            label="Link label"
            value={l.label}
            onChange={(x) => onChange(value.map((a, j) => (j === i ? { ...a, label: x } : a)))}
          />
          <Field
            label="URL"
            value={l.href}
            onChange={(x) => onChange(value.map((a, j) => (j === i ? { ...a, href: x } : a)))}
          />
          <MoveButtons
            index={i}
            length={value.length}
            onMove={(to) => onChange(move(value, i, to))}
            onDelete={() => onChange(value.filter((_, j) => j !== i))}
          />
        </div>
      ))}
      <button
        className="admin-button"
        onClick={() => onChange([...value, { label: 'New link', href: '/' }])}
      >
        <Plus size={15} />
        Add link
      </button>
    </div>
  );
}
function SettingsEditor({
  value,
  onSave,
  busy,
}: {
  value: Row;
  onSave: (v: Row) => void;
  busy: boolean;
}) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const set = (k: string, x: any) => setV({ ...v, [k]: x });
  return (
    <div className="editor-panel">
      <div className="settings-warning">
        Confirm the business phone before enabling call or WhatsApp links. Invalid numbers are
        suppressed on the public website.
      </div>
      <h2>Business information</h2>
      <div className="editor-grid">
        {['company', 'phone', 'whatsapp', 'openingHours'].map((k) => (
          <Field
            key={k}
            label={
              (
                {
                  company: 'Company name',
                  phone: 'Phone number',
                  whatsapp: 'WhatsApp number',
                  openingHours: 'Opening hours (if supplied)',
                } as Row
              )[k]
            }
            value={v[k]}
            onChange={(x) => set(k, x)}
          />
        ))}
        <Field
          label="Business description"
          value={v.description}
          onChange={(x) => set('description', x)}
          area
        />
        <Field
          label="Business address"
          value={v.address}
          onChange={(x) => set('address', x)}
          area
        />
        <Field label="Facebook URL" value={v.facebook} onChange={(x) => set('facebook', x)} />
        <Field
          label="Verified map URL"
          value={v.mapUrl}
          onChange={(x) => set('mapUrl', x)}
          hint="Leave blank until the exact location is verified."
        />
      </div>
      <ImageField label="Original CTC logo" value={v.logo} onChange={(x) => set('logo', x)} />
      <ImageField label="Favicon" value={v.favicon} onChange={(x) => set('favicon', x)} />
      <details className="editor-details" open>
        <summary>Navigation</summary>
        <LinkList
          label="Header navigation"
          value={v.navigation}
          onChange={(x) => set('navigation', x)}
        />
      </details>
      <details className="editor-details">
        <summary>Footer</summary>
        <Field
          label="Footer description"
          value={v.footerDescription}
          onChange={(x) => set('footerDescription', x)}
          area
        />
        <Field
          label="Developer credit"
          value={v.developerCredit || ''}
          onChange={(x) => set('developerCredit', x)}
        />
        <LinkList
          label="Footer links"
          value={v.footerLinks}
          onChange={(x) => set('footerLinks', x)}
        />
      </details>
      <details className="editor-details">
        <summary>Announcement bar</summary>
        <Toggle
          label="Announcement enabled"
          value={v.announcement.enabled}
          onChange={(x) => set('announcement', { ...v.announcement, enabled: x })}
        />
        <div className="editor-grid">
          <Field
            label="Announcement text"
            value={v.announcement.text}
            onChange={(x) => set('announcement', { ...v.announcement, text: x })}
          />
          <Field
            label="Announcement link"
            value={v.announcement.href}
            onChange={(x) => set('announcement', { ...v.announcement, href: x })}
          />
          <Select
            label="Background"
            value={v.announcement.style}
            onChange={(x) => set('announcement', { ...v.announcement, style: x })}
            options={[
              { label: 'Deep charcoal', value: 'dark' },
              { label: 'Antique gold', value: 'gold' },
            ]}
          />
        </div>
      </details>
      <button className="button dark" disabled={busy} onClick={() => onSave(v)}>
        Save global settings
      </button>
    </div>
  );
}
function MediaManager({
  data,
  reload,
  page,
  onPage,
  onError,
  onRemove,
}: {
  data: Row[];
  reload: () => void;
  page: number;
  onPage: (v: number) => void;
  onError: (v: string) => void;
  onRemove: (v: Row) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Row[] | null>(null);
  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const form = e.currentTarget;
    try {
      const r = await fetch('/api/admin/media', { method: 'POST', body: new FormData(form) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      form.reset();
      reload();
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form className="admin-card media-upload" onSubmit={upload}>
        <h2>Upload an image</h2>
        <p>
          JPEG, PNG, WebP or AVIF up to 4 MB. Images are verified, stripped of metadata and
          optimized to WebP.
        </p>
        <div className="editor-grid">
          <label>
            Image file
            <input
              name="file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              required
            />
          </label>
          <label>
            Descriptive alt text
            <input name="alt" required maxLength={250} />
          </label>
          <label>
            Tags / folder
            <input name="tags" maxLength={250} placeholder="e.g. products, campaign" />
          </label>
          <button className="admin-button primary" disabled={busy}>
            {busy ? 'Uploading…' : 'Upload image'}
          </button>
        </div>
      </form>
      <form
        className="admin-search"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            setResults(await api('media', 'GET', undefined, '?q=' + encodeURIComponent(q)));
          } catch (e) {
            onError(String(e));
          }
        }}
      >
        <Search size={17} />
        <input
          aria-label="Search media library"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search alt text or tags…"
        />
        <button className="admin-button">Search</button>
      </form>
      <div className="admin-media-grid">
        {(results || data).map((a) => (
          <MediaCard key={a.id} asset={a} onError={onError} onRemove={() => onRemove(a)} />
        ))}
      </div>
      {!data.length && !results && (
        <p className="empty-state">Your media library is ready for your first upload.</p>
      )}
      <div className="admin-pagination">
        <button
          className="admin-button"
          disabled={page <= 1}
          onClick={() => {
            setResults(null);
            onPage(page - 1);
          }}
        >
          Previous
        </button>
        <span>Page {page}</span>
        <button
          className="admin-button"
          disabled={data.length < 30}
          onClick={() => {
            setResults(null);
            onPage(page + 1);
          }}
        >
          Next
        </button>
      </div>
    </>
  );
}
function MediaCard({
  asset: a,
  onError,
  onRemove,
}: {
  asset: Row;
  onError: (v: string) => void;
  onRemove: () => void;
}) {
  const [alt, setAlt] = useState(a.alt);
  const [tags, setTags] = useState(a.tags);
  const [saved, setSaved] = useState(false);
  return (
    <article className="admin-media-card">
      <img src={a.url} alt={a.alt} />
      <div>
        <Field label="Alt text" value={alt} onChange={setAlt} />
        <Field label="Tags" value={tags} onChange={setTags} />
        <p>
          {a.width} × {a.height} · {Math.round(a.bytes / 1024)} KB · {a.provider}
        </p>
        <div className="inline-fields">
          <button
            className="admin-button"
            onClick={async () => {
              try {
                await api('media', 'PATCH', { id: a.id, alt, tags });
                setSaved(true);
              } catch (e) {
                onError(String(e));
              }
            }}
          >
            {saved ? 'Saved' : 'Save metadata'}
          </button>
          <button className="icon-button" aria-label="Delete image" onClick={onRemove}>
            <Trash2 size={16} />
          </button>
        </div>
        <input
          readOnly
          aria-label="Reusable image URL"
          value={a.url}
          onFocus={(e) => e.currentTarget.select()}
        />
      </div>
    </article>
  );
}
