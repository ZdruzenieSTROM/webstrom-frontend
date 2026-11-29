import {fireEvent, screen} from '@testing-library/react'
import {afterEach, describe, expect, it, vi} from 'vitest'

import {renderWithProviders} from '@/utils/testUtils'

import {ProblemsToolbar} from './ProblemsToolbar'

const rulesOrResults = {label: 'Pravidlá', href: '/strom/akcie/strom/pravidla'}

describe('ProblemsToolbar', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('prints the page on "Vytlačiť" click', () => {
    // jsdom does not implement window.print
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    renderWithProviders(<ProblemsToolbar rulesOrResults={rulesOrResults} canPrint />)

    fireEvent.click(screen.getByRole('button', {name: 'Vytlačiť'}))

    expect(print).toHaveBeenCalledTimes(1)
  })

  it('hides "Vytlačiť" when there is nothing to print', () => {
    renderWithProviders(<ProblemsToolbar rulesOrResults={rulesOrResults} canPrint={false} />)

    expect(screen.queryByRole('button', {name: 'Vytlačiť'})).toBeNull()
    expect(screen.getByRole('link', {name: 'Pravidlá'})).toBeInTheDocument()
  })

  it('links the magazine when the semester has one', () => {
    renderWithProviders(
      <ProblemsToolbar
        rulesOrResults={rulesOrResults}
        magazineUrl="/media/publications/2026/Matik_40_Z.pdf"
        canPrint
      />,
    )

    expect(screen.getByRole('link', {name: 'Časopis'})).toHaveAttribute(
      'href',
      '/media/publications/2026/Matik_40_Z.pdf',
    )
  })

  it('shows no magazine link without a magazine', () => {
    renderWithProviders(<ProblemsToolbar rulesOrResults={rulesOrResults} canPrint />)

    expect(screen.queryByRole('link', {name: 'Časopis'})).toBeNull()
  })
})
