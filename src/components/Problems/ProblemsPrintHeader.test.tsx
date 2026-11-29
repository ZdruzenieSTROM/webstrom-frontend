import {screen} from '@testing-library/react'
import {describe, expect, it} from 'vitest'

import {renderWithProviders} from '@/utils/testUtils'

import {ProblemsPrintHeader} from './ProblemsPrintHeader'

describe('ProblemsPrintHeader', () => {
  it('shows the seminar, semester, series and the deadline with seconds', () => {
    renderWithProviders(
      <ProblemsPrintHeader
        seminar="malynar"
        semester={{year: 49, season_code: 1}}
        // 21:59:30 UTC is 23:59:30 in Bratislava (CEST, +02:00)
        series={{order: 2, deadline: '2025-05-11T21:59:30Z'}}
      />,
    )

    expect(screen.getByText('Malynár - 49. ročník, letný semester')).toBeInTheDocument()
    expect(screen.getByText('2. séria')).toBeInTheDocument()
    expect(screen.getByText('Termín: 11. 05. 2025 23:59:30')).toBeInTheDocument()
  })
})
