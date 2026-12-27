export interface User {
  id: string
  name: string
  email: string
  createdAt?: string
}

export interface ShortLink {
  id: string
  title?: string
  originalUrl: string
  shortUrl: string
  alias: string
  status: 'active' | 'disabled' | 'expired'
  clicks: number
  createdAt: string
  updatedAt?: string
  expiresAt?: string | null
  lastClickedAt?: string | null
}

export interface ClickPoint {
  date: string
  clicks: number
}

export interface AnalyticsOverview {
  totalClicks: number
  clicksToday: number
  averageDailyClicks: number
  activity: ClickPoint[]
  topLinks: ShortLink[]
  devices?: Array<{ name: string; clicks: number }>
  countries?: Array<{ name: string; clicks: number }>
  timezone?: string
}

export interface ApiErrorShape {
  message: string
  errors?: Record<string, string>
  status?: number
}

export interface ListResponse<T> {
  items: T[]
  total?: number
}

export interface PublicStats {
  totalLinks?: number
  totalClicks?: number
}

export interface LinkInput {
  originalUrl: string
  title?: string
  alias?: string
  expiresAt?: string | null
  status?: 'active' | 'disabled'
}
