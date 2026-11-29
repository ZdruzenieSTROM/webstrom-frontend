import {screen} from '@testing-library/react'
import {describe, expect, it} from 'vitest'

import {renderWithProviders} from '@/utils/testUtils'

import {ProblemsPrintHeader} from './ProblemsPrintHeader'

describe('ProblemsPrintHeader', () => {
  it('shows the deadline with seconds', () => {
    // 21:59:30 UTC is 23:59:30 in Bratislava (CEST, +02:00)
    renderWithProviders(<ProblemsPrintHeader deadline="2025-05-11T21:59:30Z" />)

    expect(screen.getByText('Termín: 11. 05. 2025 23:59:30')).toBeInTheDocument()
  })
})
