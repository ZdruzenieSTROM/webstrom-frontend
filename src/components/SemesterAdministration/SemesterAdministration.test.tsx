import {screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {describe, expect, it, vi} from 'vitest'

import {apiAxios} from '@/api/apiAxios'
import {renderWithProviders} from '@/utils/testUtils'

import {SemesterAdministration} from './SemesterAdministration'

// Next turns *.svg into components through svgr; vitest has no such loader and yields a URL string
vi.mock('@/svg/close.svg', () => ({default: () => null}))

vi.mock('@/utils/useDataFromURL', () => ({
  useDataFromURL: () => ({
    id: {semesterId: 192},
    loading: {currentSeriesIsLoading: false, semesterListIsLoading: false},
    seminar: 'strom',
  }),
}))

const invitee = (first_name: string, last_name: string, is_participant: boolean) => ({
  first_name,
  last_name,
  is_participant,
})

describe('SemesterAdministration', () => {
  it('should leave the second slot empty when an odd number of participants and substitutes is invited', async () => {
    vi.mocked(apiAxios.get).mockImplementation((url: string) => {
      if (url === '/competition/semester/192') {
        return Promise.resolve({data: {id: 192, complete: false, series_set: [], publication_set: []}})
      }
      if (url === '/competition/semester/192/invitations/32/20') {
        return Promise.resolve({
          data: [
            invitee('Anna', 'Prvá', true),
            invitee('Boris', 'Druhý', false),
            invitee('Cyril', 'Tretí', false),
            invitee('Dana', 'Štvrtá', false),
          ],
        })
      }
      return Promise.reject(new Error(`unexpected GET ${url}`))
    })
    const user = userEvent.setup()
    renderWithProviders(<SemesterAdministration />)

    await user.click(await screen.findByText('Generovanie pre pozvánky'))
    await user.click(await screen.findByText('Pozvánky pre účastníkov'))

    await waitFor(() =>
      expect(document.querySelector('textarea')).toHaveValue(
        String.raw`\P{Anna Prvá}{}` +
          '\n' +
          String.raw`\N{Boris Druhý}{Cyril Tretí}` +
          '\n' +
          String.raw`\N{Dana Štvrtá}{}`,
      ),
    )
  })
})
