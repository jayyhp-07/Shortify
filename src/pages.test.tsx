import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, ThemeProvider, ToastProvider } from './contexts'
import { LandingPage } from './pages'

const createdLink = {
  id: 'link-1',
  title: 'Docs',
  originalUrl: 'https://example.com/docs',
  shortUrl: 'https://sho.rt/docs',
  alias: 'docs',
  status: 'active' as const,
  clicks: 0,
  createdAt: '2026-12-25T10:00:00.000Z',
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function renderLanding(fetchMock: ReturnType<typeof vi.fn>) {
  vi.stubGlobal('fetch', fetchMock)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter><LandingPage /></BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

function backendMock() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.endsWith('/auth/csrf')) return jsonResponse({ csrfToken: 'test-csrf' })
    if (url.endsWith('/auth/me')) return jsonResponse({ message: 'Please sign in.' }, 401)
    if (url.endsWith('/stats/public')) return jsonResponse({}, 200)
    if (url.endsWith('/public/links')) return jsonResponse(createdLink, 201)
    return jsonResponse({ message: 'Not found.' }, 404)
  })
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('landing URL shortener', () => {
  it('validates unsupported URLs before calling the create endpoint', async () => {
    const fetchMock = backendMock()
    renderLanding(fetchMock)
    fireEvent.change(screen.getByRole('textbox', { name: 'Destination URL' }), { target: { value: 'ftp://example.com/file' } })
    fireEvent.click(screen.getByRole('button', { name: /shorten url/i }))

    expect(await screen.findByText('Enter a valid HTTP or HTTPS URL.')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining('/public/links'), expect.anything())
  })

  it('shows a short link only after the API confirms creation', async () => {
    const fetchMock = backendMock()
    renderLanding(fetchMock)
    fireEvent.change(screen.getByRole('textbox', { name: 'Destination URL' }), { target: { value: 'example.com/docs' } })
    fireEvent.click(screen.getByRole('button', { name: /shorten url/i }))

    expect(await screen.findByRole('link', { name: createdLink.shortUrl })).toHaveAttribute('href', createdLink.shortUrl)
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/public/links'), expect.objectContaining({ method: 'POST' })))
  })
})
