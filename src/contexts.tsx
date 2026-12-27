import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import type { User } from './types'

type Theme = 'light' | 'dark' | 'system'
interface ThemeContextValue { theme: Theme; setTheme: (theme: Theme) => void }
const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('shortify-theme') as Theme | null) ?? 'system')
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      document.documentElement.dataset.theme = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
      document.documentElement.style.colorScheme = document.documentElement.dataset.theme
    }
    apply()
    media.addEventListener('change', apply)
    localStorage.setItem('shortify-theme', theme)
    return () => media.removeEventListener('change', apply)
  }, [theme])
  const value = useMemo(() => ({ theme, setTheme }), [theme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within ThemeProvider')
  return context
}

interface ToastMessage { id: number; message: string; type: 'success' | 'error' }
interface ToastContextValue { notify: (message: string, type?: ToastMessage['type']) => void }
const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const notify = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((current) => [...current, { id, message, type }])
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 3500)
  }, [])
  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((toast) => <div className={`toast toast-${toast.type}`} key={toast.id} role="status">{toast.message}</div>)}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used within ToastProvider')
  return context.notify
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  authError: Error | null
  csrf: string | undefined
  refresh: () => Promise<void>
  setUser: (user: User | null) => void
}
const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const notify = useToast()
  const { data: user, isLoading, error } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: api.me,
    retry: false,
    throwOnError: false,
  })
  const [csrf, setCsrf] = useState<string>()
  useEffect(() => {
    void api.csrf().then((result) => setCsrf(result.csrfToken)).catch((reason: unknown) => {
      notify(reason instanceof Error ? `Security token could not be loaded: ${reason.message}` : 'Security token could not be loaded.', 'error')
    })
  }, [notify])
  const refresh = useCallback(async () => { await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] }) }, [queryClient])
  const setUser = useCallback((value: User | null) => { queryClient.setQueryData(['auth', 'me'], value ?? undefined) }, [queryClient])
  const contextValue = useMemo(() => ({ user: user ?? null, loading: isLoading, authError: error instanceof Error ? error : null, csrf, refresh, setUser }), [user, isLoading, error, csrf, refresh, setUser])
  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
