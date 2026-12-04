import { describe, expect, it } from 'vitest'
import { safeRedirect } from '~/utils/redirect'

describe('safeRedirect', () => {
  it('keeps same-site paths with their query and hash', () => {
    expect(safeRedirect('/decks')).toBe('/decks')
    expect(safeRedirect('/cards?faction=orks#top')).toBe('/cards?faction=orks#top')
    expect(safeRedirect(['/account', '/other'])).toBe('/account')
  })

  it('rejects absolute and protocol-relative URLs', () => {
    for (const bad of [
      'https://evil.com',
      'http://evil.com/decks',
      '//evil.com',
      '//evil.com/path',
      '/\\evil.com',
      '\\\\evil.com',
      'javascript:alert(1)',
      'evil.com',
      ' //evil.com',
      // Browsers strip tabs and newlines from URLs, which would leave //evil.com.
      '/\t/evil.com',
      '/\n/evil.com',
    ]) {
      expect(safeRedirect(bad), bad).toBe('/')
    }
  })

  it('falls back for missing values and the sign-in pages themselves', () => {
    expect(safeRedirect(undefined)).toBe('/')
    expect(safeRedirect(null, '/home')).toBe('/home')
    expect(safeRedirect(42)).toBe('/')
    expect(safeRedirect('/sign-in?redirect=/x')).toBe('/')
    expect(safeRedirect('/register')).toBe('/')
  })
})
