import {screen} from '@testing-library/react'
import {describe, expect, it, vi} from 'vitest'

import {renderWithProviders} from '@/utils/testUtils'

import {ProfileDetail} from './ProfileDetail'

vi.mock('@/utils/useProfile', () => ({
  useProfile: () => ({
    profile: {
      first_name: 'Maximilián',
      last_name: 'Bartolomej',
      email: 'maximilian.bartolomej@gmail.com',
      school: {verbose_name: 'Súkromná obchodná akadémia, M. R. Štefánika 147'},
      grade_name: '4. ročník SŠ',
      phone: '',
      parent_phone: '',
    },
    isLoading: false,
  }),
}))

describe(ProfileDetail, () => {
  it('should let the e-mail wrap after "@" and before "."', () => {
    renderWithProviders(<ProfileDetail />)

    const email = screen.getByText((_, element) => element?.textContent === 'maximilian.bartolomej@gmail.com')
    expect(email.innerHTML).toBe('maximilian<wbr>.bartolomej@<wbr>gmail<wbr>.com')
  })

  it('should not break other values before a dot', () => {
    renderWithProviders(<ProfileDetail />)

    expect(screen.getByText('Súkromná obchodná akadémia, M. R. Štefánika 147').innerHTML).not.toContain('<wbr>')
    expect(screen.getByText('4. ročník SŠ').innerHTML).not.toContain('<wbr>')
  })
})
