import {fireEvent, screen, waitFor} from '@testing-library/react'
import mockRouter from 'next-router-mock'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'

import {apiAxios} from '@/api/apiAxios'
import {renderWithProviders} from '@/utils/testUtils'

import {MenuMain} from './MenuMain'

// Next turns *.svg into components through svgr; vitest has no such loader and yields a URL string
vi.mock('@/svg/menu.svg', () => ({default: () => <span data-testid="menu-icon" />}))
vi.mock('@/svg/close.svg', () => ({default: () => <span data-testid="close-icon" />}))

// the real AuthContainer creates its own axios instance on import (not part of the global apiAxios mock)
// and calls the auth endpoint on mount; BottomButtons only needs isAuthed and logout
vi.mock('@/utils/AuthContainer', () => ({
  AuthContainer: {useContainer: () => ({isAuthed: false, logout: vi.fn()})},
}))

// jsdom has no matchMedia: evaluate the min-width / max-width parts of the query against `viewportWidth`
let viewportWidth = 0
const matchesWidth = (query: string) => {
  const min = /min-width:\s*([\d.]+)px/.exec(query)
  const max = /max-width:\s*([\d.]+)px/.exec(query)
  return (!min || viewportWidth >= Number(min[1])) && (!max || viewportWidth <= Number(max[1]))
}

const renderMenu = (width: number) => {
  viewportWidth = width
  return renderWithProviders(<MenuMain />)
}

describe('MenuMain', () => {
  beforeEach(() => {
    mockRouter.setCurrentUrl('/strom')
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: matchesWidth(query),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    )
    vi.mocked(apiAxios.get).mockResolvedValue({data: []})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.style.overflow = ''
  })

  it('locks the page scroll while the full-width mobile menu is open', async () => {
    renderMenu(375)
    expect(document.body.style.overflow).not.toBe('hidden')

    fireEvent.click(screen.getByTestId('menu-icon'))
    expect(document.body.style.overflow).toBe('hidden')

    fireEvent.click(screen.getByTestId('close-icon'))
    // the lock is released after the exit transition
    await waitFor(() => expect(document.body.style.overflow).not.toBe('hidden'))
  })

  it('keeps the closed mobile menu links in the DOM', async () => {
    vi.mocked(apiAxios.get).mockResolvedValue({data: [{id: 1, caption: 'Archív', url: '/archiv/'}]})
    renderMenu(375)

    const link = await screen.findByText('Archív')
    expect(link.closest('a')).toHaveAttribute('href', '/strom/archiv')
    expect(document.body.style.overflow).not.toBe('hidden')
  })

  it('keeps the page scrollable next to the desktop menu', () => {
    renderMenu(1400)

    fireEvent.click(screen.getByTestId('menu-icon'))
    expect(screen.getByTestId('close-icon')).toBeInTheDocument()
    expect(document.body.style.overflow).not.toBe('hidden')
  })
})
