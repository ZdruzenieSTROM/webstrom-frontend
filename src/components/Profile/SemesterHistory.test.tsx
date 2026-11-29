import {screen, within} from '@testing-library/react'
import mockRouter from 'next-router-mock'
import {beforeEach, describe, expect, it, vi} from 'vitest'

import {apiAxios} from '@/api/apiAxios'
import {EventRegistration, Semester} from '@/types/api/competition'
import {renderWithProviders} from '@/utils/testUtils'
import {useProfile} from '@/utils/useProfile'

import {getSemesterHistory, SemesterHistory} from './SemesterHistory'

vi.mock('@/utils/useProfile', () => ({
  useProfile: vi.fn(),
}))

const makeSemester = (overrides: Partial<Semester>): Semester => ({
  id: 1,
  series_set: [{id: 100} as Semester['series_set'][number]],
  year: 40,
  school_year: '2025/2026',
  season_code: 0,
  start: '2025-09-01T00:00:00Z',
  end: '2026-01-31T00:00:00Z',
  additional_name: null,
  frozen_results: null,
  competition: 1,
  late_tags: [],
  ...overrides,
})

const makeRegistration = (event: number): EventRegistration => ({
  id: event * 10,
  event,
  verbose_name: '',
  school: {} as EventRegistration['school'],
  grade: {} as EventRegistration['grade'],
  profile: {} as EventRegistration['profile'],
})

const matikWinter = makeSemester({id: 11, competition: 1, year: 40, season_code: 0, start: '2025-09-01T00:00:00Z'})
const matikSummer = makeSemester({id: 12, competition: 1, year: 40, season_code: 1, start: '2026-02-01T00:00:00Z'})
const matikOld = makeSemester({
  id: 13,
  competition: 1,
  year: 39,
  school_year: '2024/2025',
  start: '2024-09-01T00:00:00Z',
})
const stromSummer = makeSemester({
  id: 21,
  competition: 0,
  year: 49,
  season_code: 1,
  school_year: '2025/2026',
  start: '2026-02-01T00:00:00Z',
})
const malynarEmpty = makeSemester({id: 31, competition: 2, year: 12, series_set: []})
const notRegistered = makeSemester({id: 14, competition: 1, year: 41, start: '2026-09-01T00:00:00Z'})

const semesterList = [matikOld, matikWinter, matikSummer, notRegistered, stromSummer, malynarEmpty]

const mockApi = (registrations: EventRegistration[], semesters: Semester[] = semesterList) => {
  const responses: Record<string, unknown> = {
    '/competition/event-registration/my/': registrations,
    '/competition/semester-list': semesters,
  }
  vi.mocked(apiAxios.get).mockImplementation((url: string) =>
    url in responses ? Promise.resolve({data: responses[url]}) : Promise.reject(new Error(`unexpected GET ${url}`)),
  )
}

describe(getSemesterHistory, () => {
  it('keeps only registered semesters, current seminar first, newest first', () => {
    // event 999 is a camp registration, not a semester
    const registrations = [11, 12, 13, 21, 999].map((event) => makeRegistration(event))

    const history = getSemesterHistory(registrations, semesterList, 1)

    expect(history.map(({seminar}) => seminar)).toStrictEqual(['matik', 'strom'])
    expect(history[0].semesters.map(({id}) => id)).toStrictEqual([12, 11, 13])
    expect(history[1].semesters.map(({id}) => id)).toStrictEqual([21])
  })

  it('orders by ročník and season, not by start date', () => {
    // start dates out of order, as in the local fixtures: zimný 44 starts after letný 44
    const winter44 = makeSemester({id: 1, competition: 0, year: 44, season_code: 0, start: '2020-09-01T00:00:00Z'})
    const summer44 = makeSemester({id: 0, competition: 0, year: 44, season_code: 1, start: '2020-02-01T00:00:00Z'})
    const summer43 = makeSemester({id: 2, competition: 0, year: 43, season_code: 1, start: '2021-02-01T00:00:00Z'})

    const history = getSemesterHistory(
      [0, 1, 2].map((event) => makeRegistration(event)),
      [winter44, summer43, summer44],
      0,
    )

    expect(history[0].semesters.map(({id}) => id)).toStrictEqual([0, 1, 2])
  })
})

describe(SemesterHistory, () => {
  beforeEach(() => {
    vi.mocked(apiAxios.get).mockReset()
    vi.mocked(useProfile).mockReturnValue({
      profile: {id: 5} as ReturnType<typeof useProfile>['profile'],
      isLoading: false,
    })
    mockRouter.setCurrentUrl('/matik/profil')
  })

  it('groups semesters by seminar with links into each seminar', async () => {
    mockApi([11, 12, 21, 999].map((event) => makeRegistration(event)))

    renderWithProviders(<SemesterHistory />)

    expect(await screen.findByRole('heading', {name: 'História semestrov'})).toBeInTheDocument()
    const headings = screen.getAllByRole('heading', {level: 3}).map((heading) => heading.textContent)
    expect(headings).toStrictEqual(['Matik', 'STROM'])

    const problemLinks = screen.getAllByRole('link', {name: 'Zadania a riešenia'})
    expect(problemLinks.map((link) => link.getAttribute('href'))).toStrictEqual([
      '/matik/zadania/40/leto',
      '/matik/zadania/40/zima',
      '/strom/zadania/49/leto',
    ])
    const resultLinks = screen.getAllByRole('link', {name: 'Poradie'})
    expect(resultLinks.map((link) => link.getAttribute('href'))).toStrictEqual([
      '/matik/poradie/40/leto',
      '/matik/poradie/40/zima',
      '/strom/poradie/49/leto',
    ])
    expect(screen.getByText('40. ročník – 2025/2026 (letný semester)')).toBeInTheDocument()
    expect(screen.queryByText(/41\. ročník/)).not.toBeInTheDocument()
  })

  it('shows a semester without series without buttons', async () => {
    mockApi([makeRegistration(31)])

    renderWithProviders(<SemesterHistory />)

    const label = await screen.findByText(/12\. ročník/)
    const row = label.closest('.archive-row') as HTMLElement
    expect(within(row).queryAllByRole('link')).toHaveLength(0)
  })

  it('shows the empty state without any semester', async () => {
    mockApi([makeRegistration(999)])

    renderWithProviders(<SemesterHistory />)

    expect(await screen.findByText('Zatiaľ nemáš za sebou žiadny semester.')).toBeInTheDocument()
  })

  it('does not request anything without a profile', () => {
    vi.mocked(useProfile).mockReturnValue({profile: undefined, isLoading: false})
    mockApi([makeRegistration(11)])

    const {container} = renderWithProviders(<SemesterHistory />)

    expect(apiAxios.get).not.toHaveBeenCalled()
    expect(container).toBeEmptyDOMElement()
  })
})
