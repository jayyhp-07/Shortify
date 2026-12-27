import QRCodeGenerator from './QRCodeGenerator';
import { lazy, Suspense, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { format, formatDistanceToNow, subDays } from 'date-fns'
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, CircleHelp, Clock3,
  ExternalLink, Eye, EyeOff, Link2, LoaderCircle, LockKeyhole, MoreHorizontal, MousePointer2,
  Plus, Search, ShieldCheck, Trash2, TrendingUp,
} from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api, normalizeLinks, normalizeUrl, convertBackendLinks } from './api'
import { useAuth, useTheme, useToast } from './contexts'
import type { LinkInput, ShortLink } from './types'
import {
  AppShell, Button, Card, ConfirmDialog, CopyButton, EmptyState, ErrorState, PublicFooter,
  PublicNavbar, QrDialog, Skeleton, StatusBadge, TextInput,
} from './components'

const emailSchema = z.string().email('Enter a valid email address.')
const passwordSchema = z.string().min(8, 'Use at least 8 characters.').max(128, 'Password must be 128 characters or fewer.')
const authSchema = z.object({ email: emailSchema, password: passwordSchema, name: z.string().optional() })
type AuthFields = z.infer<typeof authSchema>
const linkSchema = z.object({
  originalUrl: z.string().trim().min(1, 'Enter a destination URL.').max(2048, 'URLs must be 2048 characters or fewer.').refine((value) => {
    try { normalizeUrl(value); return true } catch { return false }
  }, 'Enter a valid HTTP or HTTPS URL.'),
  title: z.string().trim().max(100, 'Title must be 100 characters or fewer.').optional(),
  alias: z.string().trim().max(30).refine((value) => !value || /^[A-Za-z0-9_-]{3,30}$/.test(value), 'Use 3–30 letters, numbers, hyphens or underscores.').optional(),
  expiresAt: z.string().optional(),
})
type LinkFields = z.infer<typeof linkSchema>

function PageTitle({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode }) {
  return <div className="page-title"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>
}

function BrandAuthLayout({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <div className="auth-page"><Link to="/" className="brand auth-brand"><span className="brand-mark"><Link2 size={17} /></span>shortify</Link><main className="auth-panel"><div className="auth-heading"><span className="eyebrow">WELCOME TO SHORTIFY</span><h1>{title}</h1><p>{description}</p></div>{children}<div className="auth-footnote"><ShieldCheck size={15} />Keep your account secure with a unique password.</div></main><span className="auth-copyright">© {new Date().getFullYear()} Shortify</span></div>
}

export function LandingPage() {
  const [url, setUrl] = useState('')
  const [result, setResult] = useState<ShortLink | null>(null)
  const [urlError, setUrlError] = useState('')
  const notify = useToast()
  const { csrf } = useAuth()
  const stats = useQuery({ queryKey: ['public-stats'], queryFn: api.publicStats, retry: false })
  const shorten = useMutation({ mutationFn: (value: string) => api.publicShorten({ originalUrl: normalizeUrl(value) }, csrf), onSuccess: setResult })
  function submit() {
    setUrlError('')
    try {
      const normalized = normalizeUrl(url)
      setUrl(normalized)
      shorten.mutate(normalized)
    } catch (error) {
      setUrlError(error instanceof Error ? error.message : 'Enter a valid URL.')
    }
  }
  function updateUrl(value: string) {
    setUrl(value)
    if (!value.trim()) { setUrlError(''); return }
    try { normalizeUrl(value); setUrlError('') } catch (error) { setUrlError(error instanceof Error ? error.message : 'Enter a valid URL.') }
  }
  function paste() {
    if (!navigator.clipboard?.readText) { notify('Clipboard access is unavailable in this browser.', 'error'); return }
    void navigator.clipboard.readText().then((text) => {
      updateUrl(text)
    }).catch(() => notify('Clipboard access is unavailable in this browser.', 'error'))
  }
  function onInputKey(event: React.KeyboardEvent<HTMLInputElement>) { if (event.ctrlKey && event.key === 'Enter') submit() }
  return <div className="public-page"><PublicNavbar />
    <main>
      <section className="hero-section">
        <div className="hero-copy"><span className="eyebrow hero-eyebrow"><span className="eyebrow-dot" />LINKS THAT GET TO THE POINT</span><h1>Long links,<br /><em>made short.</em></h1><p>Create clean, memorable links and see how they perform.</p></div>
        <div className="shorten-card">
          {!result ? <><div className="shorten-label"><span>Make a short link</span><span className="subtle-label">Paste a URL to begin</span></div><div className={`url-control ${urlError ? 'has-error' : ''}`}><Link2 size={18} /><input value={url} onChange={(event) => updateUrl(event.target.value)} onKeyDown={onInputKey} placeholder="Paste a long link here" aria-label="Destination URL" aria-invalid={Boolean(urlError)} aria-describedby={urlError ? 'landing-url-error' : undefined} /><button className="paste-button" onClick={paste} type="button">Paste</button></div>{urlError && <p className="inline-error" id="landing-url-error">{urlError}</p>}{shorten.error && <p className="inline-error" role="alert">{shorten.error.message}</p>}<Button className="shorten-submit" disabled={!url.trim() || Boolean(urlError) || shorten.isPending} onClick={submit}>{shorten.isPending ? <LoaderCircle className="spin" size={17} /> : <Link2 size={17} />}{shorten.isPending ? 'Creating link…' : 'Shorten URL'}<ArrowRight size={17} /></Button><p className="privacy-note"><LockKeyhole size={13} />No account needed. Your links stay yours.</p></> :
            <div className="shorten-result"><span className="success-icon"><Check size={17} /></span><div><span className="eyebrow">YOUR SHORT LINK IS READY</span><a className="result-url" href={result.shortUrl} target="_blank" rel="noreferrer">{result.shortUrl}</a><span className="result-target">{result.originalUrl}</span></div><div className="result-actions"><CopyButton value={result.shortUrl} label="Copy link" /><a className="button button-secondary" href={result.shortUrl} target="_blank" rel="noreferrer"><ExternalLink size={16} />Open</a><QrDialog url={result.shortUrl} /><Button variant="ghost" onClick={() => { setResult(null); setUrl(''); shorten.reset() }}>Shorten another</Button></div></div>}
        </div>
        {stats.data && (stats.data.totalLinks !== undefined || stats.data.totalClicks !== undefined) && <div className="hero-stats" aria-label="Shortify public statistics">{stats.data.totalLinks !== undefined && <span><strong>{stats.data.totalLinks.toLocaleString()}</strong> links created</span>}{stats.data.totalClicks !== undefined && <span><strong>{stats.data.totalClicks.toLocaleString()}</strong> clicks tracked</span>}</div>}
      </section>
      <section id="features" className="marketing-section features-section"><div className="section-intro"><span className="eyebrow">LESS LINK. MORE SIGNAL.</span><h2>Everything you need.<br /><em>Nothing you don't.</em></h2><p>A simpler way to make every link work a little harder.</p></div><div className="feature-grid">{[
        ['01', 'Links that look right', 'Turn long, unwieldy URLs into clean links that are easy to share and remember.'],
        ['02', 'Know what gets clicked', 'See link activity over time with clear, useful analytics.'],
        ['03', 'Stay in control', 'Manage, edit, and deactivate links whenever you need to.'],
      ].map(([number, title, copy]) => <article className="feature-item" key={number}><span className="feature-number">{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></section>
      <section id="how-it-works" className="steps-section"><span className="eyebrow">THREE STEPS, ONE SHORT LINK</span><h2>From unwieldy to <em>ready.</em></h2><div className="steps-grid">{[['Paste', 'Drop in the long URL you want to share.'], ['Customize', 'Give your link a memorable title or alias.'], ['Share', 'Copy your short link and send it anywhere.']].map(([title, copy], index) => <div className="step" key={title}><span className="step-number">0{index + 1}</span><div><h3>{title}</h3><p>{copy}</p></div>{index < 2 && <ArrowRight className="step-arrow" size={18} />}</div>)}</div></section>
      <section id="benefits" className="benefit-section"><div><span className="eyebrow">BUILT FOR THE EVERYDAY</span><h2>Less clutter.<br /><em>More clarity.</em></h2><p>Shortify keeps the small but important part of sharing simple: the link. Create it, keep track of it, and move on with your day.</p><Link className="button button-primary" to="/signup">Create your account <ArrowRight size={16} /></Link></div><div className="benefit-list">{[['Thoughtful by default', 'A clean workspace that keeps the focus on your links.'], ['Useful at a glance', 'Understand engagement without digging through noise.'], ['Yours to manage', 'Your links and account settings stay in your hands.']].map(([title, copy]) => <div key={title}><span><Check size={16} /></span><div><h3>{title}</h3><p>{copy}</p></div></div>)}</div></section>
      <section id="faq" className="faq-section"><span className="eyebrow">GOOD QUESTIONS</span><h2>Frequently asked.</h2><div className="faq-list">{[['What does Shortify do?', 'Shortify turns long URLs into shorter links that are easier to share, with link management and analytics when you are signed in.'], ['Do I need an account?', 'You can create a basic short link from the home page. An account is required to manage links and see account analytics.'], ['Can I change or disable a link?', 'Yes. Sign in, open your Links page, and use the edit or status controls for that link.'], ['Is my destination URL secure?', 'Shortify only accepts HTTP and HTTPS destinations. Always review a destination before sharing it.']].map(([question, answer]) => <details className="faq-item" key={question}><summary>{question}<ChevronDown size={17} /></summary><p>{answer}</p></details>)}</div></section>
      <section className="final-cta"><span className="eyebrow">READY WHEN YOU ARE</span><h2>Make your next link <em>shortify.</em></h2><Link className="button button-light" to="/signup">Get started <ArrowRight size={16} /></Link></section>
    </main><PublicFooter /></div>
}

function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const { csrf, setUser } = useAuth()
  const navigate = useNavigate()
  const schema = authSchema.superRefine((values, context) => {
    if (mode === 'signup' && (!values.name || values.name.trim().length < 2)) {
      context.addIssue({ code: 'custom', path: ['name'], message: 'Enter your name.' })
    }
    if (values.name && values.name.length > 80) context.addIssue({ code: 'custom', path: ['name'], message: 'Name must be 80 characters or fewer.' })
  })
  const { register, handleSubmit, formState: { errors } } = useForm<AuthFields>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '', name: '' } })
  const [visible, setVisible] = useState(false)
  const mutation = useMutation({
    mutationFn: (values: AuthFields) => mode === 'login' ? api.login(values.email, values.password, csrf) : api.signup(values.name?.trim() ?? '', values.email, values.password, csrf),
    onSuccess: (user) => { setUser(user); navigate('/dashboard') },
  })
  return <form className="form-stack" onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate>
    {mode === 'signup' && <TextInput label="Name" autoComplete="name" placeholder="Your name" error={errors.name?.message} {...register('name')} />}
    <TextInput label="Email address" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
    <div className="password-field"><TextInput label="Password" type={visible ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="At least 8 characters" hint={mode === 'signup' ? 'Use at least 8 characters.' : undefined} error={errors.password?.message} {...register('password')} /><button className="password-toggle" type="button" onClick={() => setVisible((value) => !value)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
    {mode === 'login' && <div className="form-inline"><span /> <Link to="/forgot-password">Forgot password?</Link></div>}
    {mutation.error && <p className="form-error" role="alert">{mutation.error.message}</p>}
    <Button className="form-submit" type="submit" disabled={mutation.isPending}>{mutation.isPending ? <LoaderCircle className="spin" size={17} /> : null}{mode === 'login' ? 'Sign in' : 'Create account'}<ArrowRight size={17} /></Button>
    <p className="auth-switch">{mode === 'login' ? 'New to Shortify?' : 'Already have an account?'} <Link to={mode === 'login' ? '/signup' : '/login'}>{mode === 'login' ? 'Create an account' : 'Sign in'}</Link></p>
  </form>
}

export function LoginPage() {
  const location = useLocation()
  const message = (location.state as { message?: string } | null)?.message
  return <BrandAuthLayout title="Welcome back." description="Sign in to pick up where you left off.">{message && <p className="success-message" role="status">{message}</p>}<AuthForm mode="login" /></BrandAuthLayout>
}
export function SignupPage() { return <BrandAuthLayout title="Start shortening." description="Create an account to manage your links and see how they perform."><AuthForm mode="signup" /></BrandAuthLayout> }

export function ForgotPasswordPage() {
  const { csrf } = useAuth()
  const [submitted, setSubmitted] = useState(false)
  const mutation = useMutation({ mutationFn: (email: string) => api.forgotPassword(email, csrf), onSuccess: () => setSubmitted(true) })
  const form = useForm<{ email: string }>({ resolver: zodResolver(z.object({ email: emailSchema })) })
  return <BrandAuthLayout title="Reset your password." description="We'll send a reset link if an account exists for that email.">{submitted ? <div className="success-panel"><span className="success-icon"><Check size={17} /></span><h2>Check your inbox</h2><p>If an account matches that email, a password reset link is on its way.</p><Link to="/login" className="button button-secondary">Back to sign in</Link></div> : <form className="form-stack" onSubmit={form.handleSubmit(({ email }) => mutation.mutate(email))} noValidate><TextInput label="Email address" type="email" autoComplete="email" placeholder="you@example.com" error={form.formState.errors.email?.message} {...form.register('email')} />{mutation.error && <p className="form-error" role="alert">{mutation.error.message}</p>}<Button type="submit" className="form-submit" disabled={mutation.isPending}>Send reset link <ArrowRight size={17} /></Button><Link to="/login" className="back-link"><ArrowLeft size={15} /> Back to sign in</Link></form>}</BrandAuthLayout>
}

export function ResetPasswordPage() {
  const { token = '' } = useParams()
  const { csrf } = useAuth()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const schema = z.object({ password: passwordSchema, confirm: z.string() }).refine((values) => values.password === values.confirm, { path: ['confirm'], message: 'Passwords do not match.' })
  const form = useForm<{ password: string; confirm: string }>({ resolver: zodResolver(schema) })
  const mutation = useMutation({ mutationFn: (password: string) => api.resetPassword(token, password, csrf), onSuccess: () => { navigate('/login', { state: { message: 'Your password was updated. Sign in with your new password.' } }) } })
  return <BrandAuthLayout title="Choose a new password." description="Set a new password for your Shortify account."><form className="form-stack" onSubmit={form.handleSubmit(({ password }) => mutation.mutate(password))} noValidate><div className="password-field"><TextInput label="New password" type={visible ? 'text' : 'password'} autoComplete="new-password" hint="Use at least 8 characters." error={form.formState.errors.password?.message} {...form.register('password')} /><button className="password-toggle" type="button" onClick={() => setVisible((value) => !value)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></div><TextInput label="Confirm new password" type="password" autoComplete="new-password" error={form.formState.errors.confirm?.message} {...form.register('confirm')} />{mutation.error && <p className="form-error" role="alert">{mutation.error.message}</p>}<Button className="form-submit" type="submit" disabled={mutation.isPending}>Reset password <ArrowRight size={17} /></Button></form></BrandAuthLayout>
}

export function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, authError, refresh } = useAuth()
  if (loading) return <div className="route-loading"><Skeleton className="route-skeleton" /></div>
  if (!user && authError && (!('status' in authError) || authError.status !== 401)) return <div className="route-loading"><ErrorState message={authError.message} retry={() => void refresh()} /></div>
  if (!user) return <Navigate to="/login" replace />
  return <AppShell>{children}</AppShell>
}

function useLinks(search = '') {
  return useQuery({
    queryKey: ['links', search],
    queryFn: async () => {
      const response = await api.getAllUrls()
      return convertBackendLinks(response.urls)
    },
  })
}
function Stat({ label, value, icon: Icon, detail }: { label: string; value: string | number; icon: typeof Link2; detail?: string }) {
  return <Card className="stat-card"><div className="stat-top"><span>{label}</span><Icon size={17} /></div><strong>{value}</strong>{detail && <span className="stat-detail">{detail}</span>}</Card>
}

const LazyActivityChart = lazy(() => import('./ActivityChart'))

function ActivityChart({ data, emptyText }: { data: Array<{ date: string; clicks: number }>; emptyText?: string }) {
  return <Suspense fallback={<Skeleton className="chart-skeleton" />}><LazyActivityChart data={data} emptyText={emptyText} /></Suspense>
}

export function DashboardPage() {
  const linksQuery = useLinks()
  const analyticsQuery = useQuery({ queryKey: ['analytics', 'overview', '7d'], queryFn: () => api.analytics('7d') })
  const links = linksQuery.data ?? []
  const recent = [...links].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  const active = links.filter((link) => link.status === 'active').length
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const searchResults = recent.filter((link) => `${link.originalUrl} ${link.title ?? ''} ${link.alias}`.toLowerCase().includes(query.toLowerCase()))
  return <><PageTitle eyebrow="OVERVIEW" title={`Good to see you${user?.name ? `, ${user.name.split(' ')[0]}` : ''}.`} description="Here’s how your links are doing." action={<Link className="button button-primary" to="/links/new"><Plus size={16} />Create link</Link>} />
    <div className="stats-grid"><Stat label="Total links" value={linksQuery.isLoading || linksQuery.isError ? '—' : links.length} icon={Link2} /><Stat label="Total clicks" value={analyticsQuery.data?.totalClicks?.toLocaleString() ?? '—'} icon={MousePointer2} /><Stat label="Active links" value={linksQuery.isLoading || linksQuery.isError ? '—' : active} icon={TrendingUp} /></div>
    <div className="dashboard-grid"><Card className="activity-card"><div className="card-heading"><div><h2>Click activity</h2><p>Daily clicks for the last 7 days</p></div><Link to="/analytics" className="text-link">View analytics <ArrowRight size={14} /></Link></div>{analyticsQuery.isLoading ? <Skeleton className="chart-skeleton" /> : analyticsQuery.isError ? <ErrorState message={analyticsQuery.error.message} retry={() => void analyticsQuery.refetch()} /> : <ActivityChart data={analyticsQuery.data?.activity ?? []} />}</Card>
      <Card className="recent-card"><div className="card-heading"><div><h2>Recent links</h2><p>Your latest short links</p></div><Link to="/links" className="text-link">All links <ArrowRight size={14} /></Link></div>{linksQuery.isError ? <ErrorState message={linksQuery.error.message} retry={() => void linksQuery.refetch()} /> : linksQuery.isLoading ? <Skeleton className="list-skeleton" /> : <><label className="search-control"><Search size={16} /><input placeholder="Search links" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search links" /></label>{searchResults.length ? <div className="recent-links">{searchResults.slice(0, 5).map((link) => <div className="recent-link" key={link.id}><div><Link className="mono-link" to={`/links/${link.id}`}>{link.shortUrl}</Link><span className="truncated">{link.title || link.originalUrl}</span></div><span className="clicks-count">{link.clicks.toLocaleString()} <MousePointer2 size={13} /></span></div>)}</div> : <EmptyState title={query ? 'No matching links' : 'No links yet'}>{query ? 'Try another search.' : 'Create your first short link to see it here.'}</EmptyState>}</>}</Card></div>
  </>
}

export function LinksPage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)
  const query = useLinks(search)
  const notify = useToast()
  const { csrf } = useAuth()
  const queryClient = useQueryClient()
  const deleteMutation = useMutation({ mutationFn: (id: string) => api.deleteLink(id, csrf), onSuccess: () => { notify('Link deleted.'); void queryClient.invalidateQueries({ queryKey: ['links'] }) }, onError: (error) => notify(error.message, 'error') })
  const toggleMutation = useMutation({ mutationFn: (link: ShortLink) => api.updateLink(link.id, { status: link.status === 'active' ? 'disabled' : 'active' }, csrf), onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['links'] }); notify('Link status updated.') }, onError: (error) => notify(error.message, 'error') })
  const filtered = useMemo(() => {
    const values = (query.data ?? []).filter((link) => status === 'all' || link.status === status)
    return values.sort((a, b) => sort === 'oldest' ? Date.parse(a.createdAt) - Date.parse(b.createdAt) : sort === 'clicks' ? b.clicks - a.clicks : Date.parse(b.createdAt) - Date.parse(a.createdAt))
  }, [query.data, status, sort])
  const pageSize = 10
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize)
  return <><PageTitle eyebrow="YOUR WORKSPACE" title="Links" description="Create and manage the links you share." action={<Link className="button button-primary" to="/links/new"><Plus size={16} />Create link</Link>} />
    <Card className="table-card"><div className="toolbar"><label className="search-control"><Search size={16} /><input placeholder="Search links" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} aria-label="Search links" /></label><label className="select-control"><span className="sr-only">Filter by status</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}><option value="all">All statuses</option><option value="active">Active</option><option value="disabled">Disabled</option><option value="expired">Expired</option></select><ChevronDown size={14} /></label><label className="select-control"><span className="sr-only">Sort links</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="clicks">Most clicks</option></select><ChevronDown size={14} /></label></div>
      {query.isLoading ? <Skeleton className="table-skeleton" /> : query.isError ? <ErrorState message={query.error.message} retry={() => void query.refetch()} /> : filtered.length ? <><div className="table-scroll"><table><thead><tr><th>Link</th><th>Status</th><th>Clicks</th><th>Created</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{visible.map((link) => <tr key={link.id}><td><div className="link-cell"><Link className="mono-link" to={`/links/${link.id}`}>{link.shortUrl}</Link><span className="truncated">{link.title || link.originalUrl}</span></div></td><td><StatusBadge status={link.status} /></td><td>{link.clicks.toLocaleString()}</td><td>{format(new Date(link.createdAt), 'MMM d, yyyy')}</td><td className="table-actions"><CopyButton value={link.shortUrl} label="Copy" /><Link className="button button-ghost compact-button" to={`/links/${link.id}/edit`} aria-label="Edit link"><MoreHorizontal size={17} /></Link><Button variant="ghost" className="compact-button" onClick={() => toggleMutation.mutate(link)} aria-label={link.status === 'active' ? 'Disable link' : 'Enable link'}>{link.status === 'active' ? <ArrowDown size={16} /> : <ArrowUpRight size={16} />}</Button><ConfirmDialog title="Delete this link?" description="This action cannot be undone. The short link will stop redirecting." confirmLabel="Delete link" onConfirm={() => deleteMutation.mutate(link.id)}><Button variant="ghost" className="compact-button danger-icon" aria-label="Delete link"><Trash2 size={16} /></Button></ConfirmDialog></td></tr>)}</tbody></table></div><div className="table-footer"><span>{filtered.length} {filtered.length === 1 ? 'link' : 'links'}</span><div className="pagination"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><span>Page {page} of {pages}</span><Button variant="secondary" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div></> : <EmptyState title={search || status !== 'all' ? 'No links found' : 'Your link list is empty'}>{search || status !== 'all' ? 'Try changing your search or filters.' : 'Create a short link and it will appear here.'}<Link className="button button-primary" to="/links/new"><Plus size={16} />Create link</Link></EmptyState>}
    </Card>
  </>
}

function LinkForm({ link }: { link?: ShortLink }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const notify = useToast()
  const { csrf } = useAuth()
  const schema = link ? linkSchema.omit({ alias: true }) : linkSchema
  const form = useForm<LinkFields>({
    resolver: zodResolver(schema),
    defaultValues: { originalUrl: link?.originalUrl ?? '', title: link?.title ?? '', alias: '', expiresAt: link?.expiresAt ? new Date(link.expiresAt).toISOString().slice(0, 16) : '' },
  })
  const mutation = useMutation({
    mutationFn: (values: LinkFields) => {
      const input: LinkInput = {
        originalUrl: normalizeUrl(values.originalUrl),
        title: values.title?.trim() || undefined,
       alias: values.alias,
        expiresAt: values.expiresAt ? new Date(values.expiresAt).toISOString() : null,
      }
      return link ? api.updateLink(link.id, input, csrf) : api.createLink(input, csrf)
    },
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ['links'] })
      await queryClient.invalidateQueries({ queryKey: ['link', link?.id] })
      notify(link ? 'Link updated.' : 'Link created.')
      navigate(link ? `/links/${link.id}` : `/links/${created.id}`)
    },
  })
  return <form className="link-form" onSubmit={form.handleSubmit((values) => mutation.mutate(values))} noValidate>
    <Card className="form-card">
  <div className="form-section-heading">
    <span className="section-icon"><Link2 size={16} /></span>
    <div>
      <h2>Destination</h2>
      <p>The page your short link will open.</p>
    </div>
  </div>

  <TextInput label="Destination URL" type="url" placeholder="https://example.com/your-long-url" autoComplete="url" error={form.formState.errors.originalUrl?.message} {...form.register('originalUrl')} />

  <TextInput label="Title (optional)" placeholder="A name to help you recognize this link" error={form.formState.errors.title?.message} {...form.register('title')} />

  <TextInput
    label="Custom Alias (optional)"
    placeholder="e.g. jay123"
    error={form.formState.errors.alias?.message}
    {...form.register('alias')}
  />
</Card>
    <TextInput
  label="Custom Alias (optional)"
  placeholder="e.g. jay123"
  error={form.formState.errors.alias?.message}
  {...form.register('alias')}
/>  
    <Card className="form-card"><div className="form-section-heading"><span className="section-icon"><CircleHelp size={16} /></span><div><h2>Customize</h2><p>Make your short link easier to recognize.</p></div></div>{link ? <TextInput label="Custom alias" value={link.alias} readOnly hint="Aliases can't be changed after a link is created." /> : <TextInput label="Custom alias (optional)" placeholder="my-custom-link" hint="3–30 letters, numbers, hyphens or underscores." error={form.formState.errors.alias?.message} {...form.register('alias')} />}<TextInput label="Expires at (optional)" type="datetime-local" hint="The link will stop redirecting after this date and time." error={form.formState.errors.expiresAt?.message} {...form.register('expiresAt')} /></Card>
    {mutation.error && <p className="form-error" role="alert">{mutation.error.message}{mutation.error instanceof Error && 'errors' in mutation.error ? ` ${JSON.stringify((mutation.error as Error & { errors?: Record<string, string> }).errors)}` : ''}</p>}
    <div className="form-actions"><Link className="button button-secondary" to={link ? `/links/${link.id}` : '/links'}>Cancel</Link><Button type="submit" disabled={mutation.isPending}>{mutation.isPending && <LoaderCircle className="spin" size={16} />}{link ? 'Save changes' : 'Create link'}<ArrowRight size={16} /></Button></div>
  </form>
}

export function CreateLinkPage() { return <><PageTitle eyebrow="NEW LINK" title="Create a link" description="Turn a long URL into something simple to share." /><LinkForm /></> }

export function EditLinkPage() {
  const { id = '' } = useParams()
  const query = useQuery({ queryKey: ['link', id], queryFn: () => api.link(id) })
  return <><PageTitle eyebrow="EDIT LINK" title="Edit link" description="Update the destination and link details." action={<Link to={`/links/${id}`} className="button button-secondary"><ArrowLeft size={15} />Back to link</Link>} />{query.isLoading ? <Skeleton className="form-skeleton" /> : query.isError ? <ErrorState message={query.error.message} retry={() => void query.refetch()} /> : <LinkForm link={query.data} />}</>
}

export function LinkDetailsPage() {
  const { id = '' } = useParams()
  const query = useQuery({ queryKey: ['link', id], queryFn: () => api.link(id) })
  const stats = useQuery({ queryKey: ['analytics', 'link', id], queryFn: () => api.linkAnalytics(id) })
  const { csrf } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const notify = useToast()
  const remove = useMutation({ mutationFn: () => api.deleteLink(id, csrf), onSuccess: () => { notify('Link deleted.'); void queryClient.invalidateQueries({ queryKey: ['links'] }); navigate('/links') }, onError: (error) => notify(error.message, 'error') })
  if (query.isLoading) return <Skeleton className="form-skeleton" />
  if (query.isError) return <ErrorState message={query.error.message} retry={() => void query.refetch()} />
  if (!query.data) return <ErrorState message="The link details were not returned by the server." retry={() => void query.refetch()} />
  const link = query.data
  return <><PageTitle eyebrow="LINK DETAILS" title={link.title || link.alias} description={link.originalUrl} action={<div className="title-actions"><Link className="button button-secondary" to={`/links/${id}/edit`}>Edit link</Link><ConfirmDialog title="Delete this link?" description="This action cannot be undone. The short link will stop redirecting." confirmLabel="Delete link" onConfirm={() => remove.mutate()}><Button variant="danger"><Trash2 size={16} />Delete</Button></ConfirmDialog></div>} />
    <Card className="link-overview"><div><span className="eyebrow">SHORT URL</span><a href={link.shortUrl} className="detail-short-url" target="_blank" rel="noreferrer">{link.shortUrl}<ExternalLink size={15} /></a></div><div className="detail-actions"><StatusBadge status={link.status} /><CopyButton value={link.shortUrl} /><QrDialog url={link.shortUrl} /></div></Card>
    <div className="detail-stats"><Stat label="Total clicks" value={link.clicks.toLocaleString()} icon={MousePointer2} /><Stat label="Created" value={format(new Date(link.createdAt), 'MMM d, yyyy')} icon={Clock3} /><Stat label="Last clicked" value={link.lastClickedAt ? formatDistanceToNow(new Date(link.lastClickedAt), { addSuffix: true }) : 'Never'} icon={TrendingUp} /></div>
    <div className="detail-info-grid"><Card className="info-card"><h2>Link information</h2><dl><div><dt>Destination</dt><dd><a href={link.originalUrl} target="_blank" rel="noreferrer">{link.originalUrl}<ExternalLink size={13} /></a></dd></div><div><dt>Created</dt><dd>{format(new Date(link.createdAt), 'MMM d, yyyy, h:mm a')}</dd></div><div><dt>Last updated</dt><dd>{link.updatedAt ? format(new Date(link.updatedAt), 'MMM d, yyyy, h:mm a') : '—'}</dd></div><div><dt>Expires</dt><dd>{link.expiresAt ? format(new Date(link.expiresAt), 'MMM d, yyyy, h:mm a') : 'Never'}</dd></div></dl></Card>

<Card className="info-card">
  <QRCodeGenerator value={link.shortUrl} />
</Card>

<Card className="detail-chart"><div className="card-heading"><div><h2>Link activity</h2><p>Click activity over the last 30 days</p></div></div>{stats.isLoading ? <Skeleton className="chart-skeleton" /> : stats.isError ? <ErrorState message={stats.error.message} retry={() => void stats.refetch()} /> : stats.data ? <ActivityChart data={stats.data.activity} /> : <EmptyState title="No analytics available">Analytics were not returned for this link.</EmptyState>}</Card></div>
  </>
}

export function AnalyticsPage() {
  const [range, setRange] = useState('30d')
  const [view, setView] = useState<'daily' | 'weekly'>('daily')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const query = useQuery({ queryKey: ['analytics', 'overview', range, from, to], queryFn: () => api.analytics(range, from || undefined, to || undefined) })
  const data = query.data
  const chartData = useMemo(() => {
    if (!data || view === 'daily') return data?.activity ?? []
    const grouped = new Map<string, number>()
    for (const point of data.activity) {
      const date = new Date(point.date)
      const weekStart = subDays(date, (date.getDay() + 6) % 7)
      const key = format(weekStart, 'yyyy-MM-dd')
      grouped.set(key, (grouped.get(key) ?? 0) + point.clicks)
    }
    return Array.from(grouped, ([date, clicks]) => ({ date, clicks }))
  }, [data, view])
  return <><PageTitle eyebrow="PERFORMANCE" title="Analytics" description="Understand when and where your links are getting attention." />
    <div className="analytics-controls"><div className="range-tabs" role="group" aria-label="Analytics date range">{[['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days']].map(([value, label]) => <button key={value} className={range === value ? 'selected' : ''} onClick={() => { setRange(value); setFrom(''); setTo('') }}>{label}</button>)}</div><div className="date-range"><TextInput type="date" label="From" value={from} onChange={(event) => { setFrom(event.target.value); setRange('custom') }} /><TextInput type="date" label="To" value={to} onChange={(event) => { setTo(event.target.value); setRange('custom') }} /></div></div>
    {query.isLoading ? <div className="stats-grid"><Skeleton className="stat-skeleton" /><Skeleton className="stat-skeleton" /><Skeleton className="stat-skeleton" /></div> : query.isError ? <ErrorState message={query.error.message} retry={() => void query.refetch()} /> : data ? <>
      <div className="stats-grid"><Stat label="Total clicks" value={data.totalClicks.toLocaleString()} icon={MousePointer2} /><Stat label="Clicks today" value={data.clicksToday.toLocaleString()} icon={TrendingUp} /><Stat label="Daily average" value={data.averageDailyClicks.toLocaleString()} icon={Clock3} /></div>
      <Card className="analytics-chart-card"><div className="card-heading"><div><h2>Click activity</h2><p>{range === 'custom' ? 'Selected date range' : `Last ${range.replace('d', ' days')}`}</p></div><div className="view-switch"><button className={view === 'daily' ? 'selected' : ''} onClick={() => setView('daily')}>Daily</button><button className={view === 'weekly' ? 'selected' : ''} onClick={() => setView('weekly')}>Weekly</button></div></div><ActivityChart data={chartData} /></Card>
      <div className="analytics-breakdowns"><Card><div className="card-heading"><div><h2>Top links</h2><p>Most clicked in this period</p></div></div>{data.topLinks.length ? <div className="top-links">{data.topLinks.slice(0, 10).map((link, index) => <div key={link.id} className="top-link-row"><span className="rank">{String(index + 1).padStart(2, '0')}</span><div><Link to={`/links/${link.id}`} className="mono-link">{link.shortUrl}</Link><span className="truncated">{link.title || link.originalUrl}</span></div><strong>{link.clicks.toLocaleString()} <small>clicks</small></strong></div>)}</div> : <EmptyState title="No link activity yet">Your top links will appear here once they get clicks.</EmptyState>}</Card>
        {data.devices?.length || data.countries?.length ? <Card className="breakdown-card"><div className="card-heading"><div><h2>Audience</h2><p>Breakdown from available click data</p></div></div>{data.devices?.length ? <Breakdown title="Devices" items={data.devices} /> : null}{data.countries?.length ? <Breakdown title="Countries" items={data.countries} /> : null}</Card> : null}
      </div><p className="timezone-note"><Clock3 size={14} />Dates shown in {data.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'your local timezone'}.</p>
    </> : <EmptyState title="No analytics available">There is no click activity for this period yet.</EmptyState>}
  </>
}

function Breakdown({ title, items }: { title: string; items: Array<{ name: string; clicks: number }> }) {
  return <section className="breakdown-section"><h3>{title}</h3>{items.map((item) => <div className="breakdown-row" key={item.name}><span>{item.name}</span><strong>{item.clicks.toLocaleString()}</strong></div>)}</section>
}

function SettingsNav() {
  return <nav className="settings-nav" aria-label="Settings">{[['/settings/profile', 'Profile'], ['/settings/security', 'Security'], ['/settings/account', 'Account']].map(([to, label]) => <Link key={to} to={to} className={location.pathname === to ? 'active' : ''}>{label}</Link>)}</nav>
}

export function ProfileSettingsPage() {
  const { user, csrf, refresh } = useAuth()
  const notify = useToast()
  const form = useForm<{ name: string; email: string }>({ defaultValues: { name: user?.name ?? '', email: user?.email ?? '' }, resolver: zodResolver(z.object({ name: z.string().trim().min(2, 'Name must have at least 2 characters.').max(80), email: emailSchema })) })
  const mutation = useMutation({ mutationFn: (values: { name: string; email: string }) => api.updateProfile(values, csrf), onSuccess: async () => { await refresh(); notify('Profile updated.') } })
  return <><SettingsHeader title="Profile" description="Manage the personal details on your account." /><div className="settings-layout"><SettingsNav /><Card className="settings-card"><form className="form-stack" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}><TextInput label="Name" autoComplete="name" error={form.formState.errors.name?.message} {...form.register('name')} /><TextInput label="Email address" type="email" autoComplete="email" error={form.formState.errors.email?.message} {...form.register('email')} />{mutation.error && <p className="form-error" role="alert">{mutation.error.message}</p>}<div className="form-actions"><Button type="submit" disabled={mutation.isPending}>Save profile</Button></div></form></Card></div></>
}

export function SecuritySettingsPage() {
  const { csrf } = useAuth()
  const notify = useToast()
  const form = useForm<{ currentPassword: string; newPassword: string; confirm: string }>({ resolver: zodResolver(z.object({ currentPassword: z.string().min(1, 'Enter your current password.'), newPassword: passwordSchema, confirm: z.string() }).refine((value) => value.newPassword === value.confirm, { path: ['confirm'], message: 'Passwords do not match.' })) })
  const mutation = useMutation({ mutationFn: (values: { currentPassword: string; newPassword: string }) => api.changePassword(values.currentPassword, values.newPassword, csrf), onSuccess: () => { form.reset(); notify('Password updated.') } })
  return <><SettingsHeader title="Security" description="Change your password to keep your account secure." /><div className="settings-layout"><SettingsNav /><Card className="settings-card"><form className="form-stack" onSubmit={form.handleSubmit(({ currentPassword, newPassword }) => mutation.mutate({ currentPassword, newPassword }))}><TextInput label="Current password" type="password" autoComplete="current-password" error={form.formState.errors.currentPassword?.message} {...form.register('currentPassword')} /><TextInput label="New password" type="password" autoComplete="new-password" hint="Use at least 8 characters." error={form.formState.errors.newPassword?.message} {...form.register('newPassword')} /><TextInput label="Confirm new password" type="password" autoComplete="new-password" error={form.formState.errors.confirm?.message} {...form.register('confirm')} />{mutation.error && <p className="form-error" role="alert">{mutation.error.message}</p>}<div className="form-actions"><Button type="submit" disabled={mutation.isPending}>Update password</Button></div></form></Card></div></>
}

export function AccountSettingsPage() {
  const { csrf, setUser, user } = useAuth()
  const navigate = useNavigate()
  const notify = useToast()
  const [confirmation, setConfirmation] = useState('')
  const [password, setPassword] = useState('')
  const mutation = useMutation({ mutationFn: () => api.deleteAccount(password, csrf), onSuccess: () => { setUser(null); navigate('/'); notify('Your account was deleted.') }, onError: (error) => notify(error.message, 'error') })
  return <><SettingsHeader title="Account" description="Manage your account and its data." /><div className="settings-layout"><SettingsNav /><div className="account-settings"><Card className="settings-card"><h2>Appearance</h2><p>Your theme preference is saved on this device.</p><ThemePreferences /></Card><Card className="settings-card danger-zone"><span className="eyebrow">IRREVERSIBLE ACTION</span><h2>Delete account</h2><p>Permanently delete your Shortify account and associated links. This action cannot be undone.</p><label className="field"><span className="field-label">Type DELETE to confirm</span><input className="input" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label><TextInput label="Current password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />{mutation.error && <p role="alert" className="form-error">{mutation.error.message}</p>}<ConfirmDialog title="Delete your account?" description={`This will permanently delete the account for ${user?.email ?? 'you'} and its links.`} confirmLabel="Delete account" onConfirm={() => mutation.mutate()}><Button variant="danger" disabled={confirmation !== 'DELETE' || !password || mutation.isPending}><Trash2 size={16} />Delete account</Button></ConfirmDialog></Card></div></div></>
}

function ThemePreferences() {
  const { theme, setTheme } = useTheme()
  return <div className="theme-options" role="group" aria-label="Theme preference">{(['light', 'dark', 'system'] as const).map((value) => <button key={value} className={theme === value ? 'active' : ''} onClick={() => setTheme(value)}>{value[0].toUpperCase() + value.slice(1)}</button>)}</div>
}

function SettingsHeader({ title, description }: { title: string; description: string }) {
  return <><PageTitle eyebrow="PREFERENCES" title={title} description={description} /><div className="settings-title-rule" /></>
}

export function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const privacy = kind === 'privacy'
  return <div className="public-page"><PublicNavbar /><main className="legal-main"><span className="eyebrow">SHORTIFY · {privacy ? 'PRIVACY' : 'TERMS'}</span><h1>{privacy ? 'Privacy, plainly.' : 'Terms of service.'}</h1><p className="legal-intro">Last updated: December 25, 2026</p>{privacy ? <><h2>Information we collect</h2><p>Shortify processes the account details, destination URLs, and link activity needed to provide link creation and analytics features. The exact data processed depends on your use of the service and the connected backend.</p><h2>How information is used</h2><p>Information is used to operate, secure, and improve link management features, and to respond to support requests. Shortify does not claim that public statistics or analytics are available unless the service returns them.</p><h2>Your choices</h2><p>You can update your profile or delete your account in Settings. Contact the service operator for privacy requests or questions about retention and data processing.</p><h2>Security</h2><p>Use a unique password and keep your sign-in details private. Network and server-side security depend on the backend deployment.</p></> : <><h2>Using Shortify</h2><p>You may use Shortify to create and manage links for lawful purposes. You are responsible for the destinations you share and must not use the service to distribute harmful, deceptive, or unauthorized content.</p><h2>Links and availability</h2><p>Short links depend on service availability and may be disabled or removed. Do not rely on a short link as the only copy of important information.</p><h2>Your account</h2><p>Keep your account credentials secure and provide accurate profile details. You can delete your account in Settings.</p><h2>Service changes</h2><p>Shortify may update or discontinue features. These terms apply to your use of the service and may be updated when needed.</p></>}<Link className="back-link legal-back" to="/"> <ArrowLeft size={15} />Back to Shortify</Link></main><PublicFooter /></div>
}

export function UnavailablePage() {
  return <div className="standalone-message"><span className="empty-icon"><Link2 size={20} /></span><span className="eyebrow">LINK UNAVAILABLE</span><h1>This link isn't available.</h1><p>It may have expired, been disabled, or no longer exist.</p><Link className="button button-primary" to="/">Go to Shortify <ArrowRight size={15} /></Link></div>
}

export function NotFoundPage() {
  return <div className="standalone-message"><span className="eyebrow">404 · NOT FOUND</span><h1>That page went elsewhere.</h1><p>We couldn't find the page you're looking for.</p><Link className="button button-primary" to="/">Back to Shortify <ArrowRight size={15} /></Link></div>
}

export function AppLinkRedirect() { return <Navigate to="/link-unavailable" replace /> }
