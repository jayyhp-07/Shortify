import { useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  BarChart3, Check, ChevronDown, Copy, Link2, LogOut, Menu, Moon, Plus, QrCode,
  Settings, Sun, X,
} from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { useAuth, useTheme, useToast } from './contexts'
import { api } from './api'

export function Button({ className = '', variant = 'primary', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  return <button className={`button button-${variant} ${className}`} {...props} />
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; error?: string }) {
  const { label, hint, error, id, ...inputProps } = props
  const inputId = id ?? inputProps.name
  return (
    <div className="field">
      {label && <label className="field-label" htmlFor={inputId}>{label}</label>}
      <input id={inputId} className={`input ${error ? 'input-error' : ''}`} aria-invalid={Boolean(error)} aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined} {...inputProps} />
      {error && <span className="field-error" id={`${inputId}-error`}>{error}</span>}
      {!error && hint && <span className="field-hint" id={`${inputId}-hint`}>{hint}</span>}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><Link2 size={20} /></span><h3>{title}</h3><p>{children}</p>{action}</div>
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return <div className="error-state" role="alert"><p>{message}</p>{retry && <Button variant="secondary" onClick={retry}>Try again</Button>}</div>
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <span className={`skeleton ${className}`} aria-label="Loading" />
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge status-${status}`}>{status}</span>
}

export function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const notify = useToast()
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      notify('Copied to clipboard')
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      notify('Clipboard access is unavailable in this browser.', 'error')
    }
  }
  return <Button variant="secondary" onClick={() => void copy()} aria-label={label}><span className="button-icon">{copied ? <Check size={16} /> : <Copy size={16} />}</span>{copied ? 'Copied' : label}</Button>
}

export function QrDialog({ url }: { url: string }) {
  const [open, setOpen] = useState(false)
  const notify = useToast()
  function download(format: 'png' | 'svg') {
    const svg = document.querySelector<SVGSVGElement>('#shortify-qr')
    if (!svg) return
    const serializer = new XMLSerializer()
    const source = serializer.serializeToString(svg)
    if (format === 'svg') {
      const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' })
      downloadBlob(blob, 'shortify-qr.svg')
      return
    }
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 512
      canvas.height = 512
      const context = canvas.getContext('2d')
      if (!context) { notify('Could not create QR image.', 'error'); return }
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((blob) => { if (blob) downloadBlob(blob, 'shortify-qr.png') })
    }
    image.onerror = () => notify('Could not create QR image.', 'error')
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`
  }
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild><Button variant="secondary"><QrCode size={16} /> QR code</Button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content" aria-describedby="qr-description">
          <div className="dialog-heading"><div><Dialog.Title>QR code</Dialog.Title><Dialog.Description id="qr-description">Scan this code to open the short link.</Dialog.Description></div><Dialog.Close asChild><Button variant="ghost" aria-label="Close dialog"><X size={18} /></Button></Dialog.Close></div>
          <div className="qr-preview"><QRCodeSVG id="shortify-qr" value={url} size={216} bgColor="#ffffff" fgColor="#000000" level="M" includeMargin /></div>
          <code className="qr-url">{url}</code>
          <div className="dialog-actions"><Button variant="secondary" onClick={() => download('svg')}>Download SVG</Button><Button onClick={() => download('png')}>Download PNG</Button></div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function downloadBlob(blob: Blob, filename: string) {
  const anchor = document.createElement('a')
  anchor.href = URL.createObjectURL(blob)
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(anchor.href)
}

export function ConfirmDialog({ title, description, confirmLabel, onConfirm, children }: { title: string; description: string; confirmLabel: string; onConfirm: () => void; children: ReactNode }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content dialog-small">
          <Dialog.Title>{title}</Dialog.Title><Dialog.Description>{description}</Dialog.Description>
          <div className="dialog-actions"><Dialog.Close asChild><Button variant="secondary">Cancel</Button></Dialog.Close><Dialog.Close asChild><Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button></Dialog.Close></div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

const navigation = [
  { to: '/dashboard', label: 'Overview', icon: BarChart3, end: true },
  { to: '/links', label: 'Links', icon: Link2 },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings/profile', label: 'Settings', icon: Settings },
]

export function AppShell({ children }: { children: ReactNode }) {
  const { user, csrf, setUser } = useAuth()
  const notify = useToast()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  async function logout() {
    try {
      await api.logout(csrf)
      setUser(null)
      navigate('/login')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not sign out.', 'error')
    }
  }
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <Link className="brand" to="/dashboard"><span className="brand-mark"><Link2 size={17} /></span>shortify</Link>
        <div className="sidebar-label">Workspace</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}><Icon size={17} />{label}</NavLink>)}
        </nav>
        <Link className="button button-primary sidebar-create" to="/links/new"><Plus size={16} />Create link</Link>
        <div className="sidebar-spacer" />
        <div className="user-menu"><div className="avatar">{(user?.name ?? user?.email ?? 'U').slice(0, 1).toUpperCase()}</div><div className="user-meta"><strong>{user?.name ?? 'Your account'}</strong><span>{user?.email ?? ''}</span></div><button className="icon-button" aria-label="Sign out" onClick={() => void logout()}><LogOut size={16} /></button></div>
      </aside>
      {mobileOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <main className="app-main">
        <header className="app-topbar"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={19} /></button><div className="topbar-spacer" /><ThemeToggle compact /></header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  )
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme()
  return (
    <label className={`theme-select ${compact ? 'theme-compact' : ''}`}>
      {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
      <span className="sr-only">Color theme</span>
      <select aria-label="Color theme" value={theme} onChange={(event) => setTheme(event.target.value as 'light' | 'dark' | 'system')}>
        <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
      </select>
      <ChevronDown size={13} />
    </label>
  )
}

export function PublicNavbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  return <header className="public-nav"><Link className="brand" to="/"><span className="brand-mark"><Link2 size={17} /></span>shortify</Link><nav className={`public-links ${menuOpen ? 'public-links-open' : ''}`} aria-label="Main navigation"><a href="/#features" onClick={() => setMenuOpen(false)}>Features</a><a href="/#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a><a href="/#benefits" onClick={() => setMenuOpen(false)}>Benefits</a><a href="/#faq" onClick={() => setMenuOpen(false)}>FAQ</a></nav><div className="public-actions"><ThemeToggle compact /><Link className="button button-ghost nav-login" to="/login">Log in</Link><Link className="button button-primary" to="/signup">Get started</Link><button className="icon-button public-menu-button" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}>{menuOpen ? <X size={18} /> : <Menu size={18} />}</button></div></header>
}

export function PublicFooter() {
  return <footer className="public-footer"><Link className="brand" to="/"><span className="brand-mark"><Link2 size={17} /></span>shortify</Link><span>Links, with a little less baggage.</span><nav><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/login">Account</Link></nav></footer>
}

