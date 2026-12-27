import type {
  AnalyticsOverview,
  ApiErrorShape,
  LinkInput,
  ListResponse,
  PublicStats,
  ShortLink,
  User,
} from './types'

const baseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? ''

export class ApiError extends Error implements ApiErrorShape {
  status: number
  errors?: Record<string, string>

  constructor(message: string, status: number, errors?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  })

  if (!response.ok) {
    const payload = await response.json()
      .then((value: unknown) => value as Partial<ApiErrorShape>)
      .catch((): Partial<ApiErrorShape> => ({}))
    const messages: Record<number, string> = {
      400: 'The request could not be understood.',
      401: 'Please sign in to continue.',
      403: 'You do not have permission to do that.',
      404: 'The requested item could not be found.',
      409: 'That alias is already in use.',
      422: 'Please check the information you entered.',
      429: 'Too many requests. Please try again shortly.',
      500: 'The server encountered an error. Please try again.',
    }
    throw new ApiError(payload.message ?? messages[response.status] ?? 'Something went wrong.', response.status, payload.errors)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

function csrfHeaders(token?: string): HeadersInit {
  return token ? { 'X-CSRF-Token': token } : {}
}

export const api = {
  csrf: () => request<{ csrfToken: string }>('/auth/csrf'),
  me: () => request<User>('/auth/me'),
  login: (email: string, password: string, csrf?: string) =>
    request<User>('/auth/login', { method: 'POST', headers: csrfHeaders(csrf), body: JSON.stringify({ email, password }) }),
  signup: (name: string, email: string, password: string, csrf?: string) =>
    request<User>('/auth/signup', { method: 'POST', headers: csrfHeaders(csrf), body: JSON.stringify({ name, email, password }) }),
  logout: (csrf?: string) => request<void>('/auth/logout', { method: 'POST', headers: csrfHeaders(csrf) }),
  forgotPassword: (email: string, csrf?: string) =>
    request<void>('/auth/forgot-password', { method: 'POST', headers: csrfHeaders(csrf), body: JSON.stringify({ email }) }),
  resetPassword: (token: string, password: string, csrf?: string) =>
    request<void>('/auth/reset-password', { method: 'POST', headers: csrfHeaders(csrf), body: JSON.stringify({ token, password }) }),
  updateProfile: (input: Pick<User, 'name' | 'email'>, csrf?: string) =>
    request<User>('/users/me', { method: 'PATCH', headers: csrfHeaders(csrf), body: JSON.stringify(input) }),
  changePassword: (currentPassword: string, newPassword: string, csrf?: string) =>
    request<void>('/users/me/password', { method: 'PUT', headers: csrfHeaders(csrf), body: JSON.stringify({ currentPassword, newPassword }) }),
 deleteAccount: (currentPassword: string, csrf?: string) =>
  request<void>('/users/me', { method: 'DELETE', headers: csrfHeaders(csrf), body: JSON.stringify({ currentPassword }) }),

publicShorten: (input: Pick<LinkInput, 'originalUrl'>, _csrf?: string) =>
  request<ShortLink>('/api/urls/shorten', {
    method: 'POST',
    body: JSON.stringify({ originalUrl: input.originalUrl }),
  }),


createLink: (input: LinkInput, csrf?: string) =>
  request<ShortLink>('/api/urls/shorten', {
    method: 'POST',
    headers: csrfHeaders(csrf),
    body: JSON.stringify({
      originalUrl: input.originalUrl,
      title: input.title,
      customAlias: input.alias,
      expiresAt: input.expiresAt,
    }),
  }),


getAllUrls: () =>
  request<{
    success: boolean
    count: number
    urls: Array<{
      _id: string
      originalUrl: string
      shortCode: string
      clicks: number
      createdAt: string
    }>
  }>('/api/urls/all'),

  links: (search = '') =>
    request<ListResponse<ShortLink> | ShortLink[]>(`/links${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  link: (id: string) => request<ShortLink>(`/api/urls/id/${encodeURIComponent(id)}`),
  updateLink: (id: string, input: Partial<LinkInput>, csrf?: string) =>
  request<ShortLink>(`/api/urls/id/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: csrfHeaders(csrf),
    body: JSON.stringify(input)
  }),

deleteLink: (id: string, csrf?: string) =>
  request<{ message: string }>(`/api/urls/id/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: csrfHeaders(csrf)
  }),
  analytics: (range: string, from?: string, to?: string) => {
    const params = new URLSearchParams({ range })
    if (from) params.set('from', from)
    if (to) params.set('to', to)
    return request<AnalyticsOverview>(`/analytics/overview?${params.toString()}`)
  },
  linkAnalytics: (id: string, _range = '30d') =>
   request<AnalyticsOverview>(`/api/urls/id/${encodeURIComponent(id)}`),
  publicStats: () => request<PublicStats>('/stats/public'),
}

export function normalizeLinks(response: ListResponse<ShortLink> | ShortLink[]): ShortLink[] {
  return Array.isArray(response) ? response : response.items
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim()
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  const parsed = new URL(candidate)
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Enter a valid HTTP or HTTPS URL.')
  if (candidate.length > 2048) throw new Error('URLs must be 2048 characters or fewer.')
  return candidate
}
export function convertBackendLinks(urls: Array<{
  _id: string
  originalUrl: string
  shortCode: string
  clicks: number
  createdAt: string
}>): ShortLink[] {
  return urls.map((url) => ({
    id: url._id,
    originalUrl: url.originalUrl,
    shortUrl: `${baseUrl}/api/urls/${url.shortCode}`,
    alias: url.shortCode,
    status: 'active',
    clicks: url.clicks,
    createdAt: url.createdAt,
  }))
}
