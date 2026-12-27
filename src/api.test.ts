import { describe, expect, it } from 'vitest'
import { normalizeUrl } from './api'

describe('normalizeUrl', () => {
  it('adds https when the input has no scheme', () => {
    expect(normalizeUrl('example.com/path')).toBe('https://example.com/path')
  })

  it('preserves valid HTTP and HTTPS URLs', () => {
    expect(normalizeUrl('http://example.com')).toBe('http://example.com')
    expect(normalizeUrl('https://example.com/path?q=1')).toBe('https://example.com/path?q=1')
  })

  it('rejects non-web protocols and overlong URLs', () => {
    expect(() => normalizeUrl('ftp://example.com')).toThrow('HTTP or HTTPS')
    expect(() => normalizeUrl(`example.com/${'a'.repeat(2048)}`)).toThrow('2048 characters')
  })
})
