import {screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {describe, expect, it} from 'vitest'

import {Gallery} from '@/types/api/cms'
import {Competition, CompetitionType, Event, Publication} from '@/types/api/competition'
import {renderWithProviders} from '@/utils/testUtils'

import {CompetitionPage} from './CompetitionPage'

// Competition types as in the BE fixture
const SEMINAR = {id: 0, name: 'Seminár', short_name: 'seminár'} satisfies CompetitionType
const SUTAZ = {id: 1, name: 'Jednodňová tímová súťaž', short_name: 'súťaž'} satisfies CompetitionType
const TABOR = {id: 2, name: 'Tábor', short_name: 'tábor'} satisfies CompetitionType
const SIFROVACKA = {id: 3, name: 'Šifrovačka', short_name: 'šifrovačka'} satisfies CompetitionType
const ROBOTICKA = {id: 4, name: 'Robotická tímová súťaž', short_name: 'súťaž'} satisfies CompetitionType

// Publication type ids: 0 Zadania, 1 Poradie, 2 Brožúra, 3 Pozvánka
const makePublication = (id: number, publicationType: number, file: string): Publication => ({
  id,
  name: null,
  file,
  publication_type: publicationType,
  event: null,
  order: null,
})

const makeGallery = (id: number, name: string, galleryLink: string): Gallery => ({
  id,
  name,
  gallery_link: galleryLink,
  event: 1,
  event_name: null,
})

const makeEvent = (overrides: Partial<Event> & Pick<Event, 'id'>): Event => ({
  can_participate: false,
  is_registered: false,
  publication_set: [],
  galleries: [],
  location: null,
  year: 25,
  school_year: '2025/2026',
  season_code: 0,
  start: '2025-11-20T08:00:00Z',
  end: '2025-11-20T16:00:00Z',
  additional_name: null,
  competition: 1,
  ...overrides,
})

const makeCompetition = (overrides: Partial<Competition>): Competition => ({
  id: 1,
  competition_type: SUTAZ,
  upcoming_or_current_event: null,
  history_events: [],
  name: 'Lomihlav',
  slug: 'lomihlav',
  start_year: 2000,
  description: null,
  rules: null,
  who_can_participate: null,
  min_years_until_graduation: null,
  sites: [1],
  permission_group: null,
  long_description: null,
  ...overrides,
})

const renderCompetition = (overrides: Partial<Competition>) =>
  renderWithProviders(<CompetitionPage competition={makeCompetition(overrides)} />)

// One history row: its title heading and its buttons. The row has no role of its own, so the
// .archive-row class of ArchiveRow is the only way to find it from the heading
const getHistoryRow = (title: string) => {
  const row = screen.getByRole('heading', {level: 2, name: title}).closest<HTMLElement>('.archive-row')
  if (!row) throw new Error(`History row "${title}" not found`)
  return within(row)
}

// count events from the newest, e.g. 16. ročník down to 1. ročník
const makeEvents = (count: number) =>
  Array.from({length: count}, (_, index) => makeEvent({id: index + 1, year: count - index, school_year: null}))

// Titles of makeEvents found by text: role queries over 16 rows are slow in jsdom
const queryTitles = () => screen.queryAllByText(/^\d+\. ročník$/)

// The first render warms up MUI and takes seconds on a busy machine, more than the default 5 s timeout
describe('competition history on an akcie page', {timeout: 15_000}, () => {
  describe('súťaž', () => {
    it('should link Zadania, Brožúra and Poradie of a past event to their files', () => {
      renderCompetition({
        history_events: [
          makeEvent({
            id: 1,
            publication_set: [
              makePublication(11, 0, '/media/publications/lomihlav-25-zadania.pdf'),
              makePublication(12, 2, '/media/publications/lomihlav-25-brozura.pdf'),
              makePublication(13, 1, '/media/publications/lomihlav-25-poradie.pdf'),
            ],
          }),
        ],
      })

      const row = getHistoryRow('25. ročník \u2013 2025/2026')
      expect(row.getByRole('link', {name: 'Zadania'})).toHaveAttribute(
        'href',
        '/media/publications/lomihlav-25-zadania.pdf',
      )
      expect(row.getByRole('link', {name: 'Brožúra'})).toHaveAttribute(
        'href',
        '/media/publications/lomihlav-25-brozura.pdf',
      )
      expect(row.getByRole('link', {name: 'Poradie'})).toHaveAttribute(
        'href',
        '/media/publications/lomihlav-25-poradie.pdf',
      )
      expect(screen.queryByText('Riešenia')).toBeNull()
    })

    it('should show no Brožúra link for an event without a Brožúra', () => {
      renderCompetition({
        history_events: [
          makeEvent({
            id: 1,
            publication_set: [
              makePublication(11, 0, '/media/publications/lomihlav-25-zadania.pdf'),
              makePublication(13, 1, '/media/publications/lomihlav-25-poradie.pdf'),
            ],
          }),
        ],
      })

      const row = getHistoryRow('25. ročník \u2013 2025/2026')
      expect(row.getByRole('link', {name: 'Zadania'})).toBeInTheDocument()
      expect(row.getByRole('link', {name: 'Poradie'})).toBeInTheDocument()
      expect(row.queryByRole('link', {name: 'Brožúra'})).toBeNull()
    })

    it('should show only the title of an event without publications and photos', () => {
      renderCompetition({history_events: [makeEvent({id: 1})]})

      expect(getHistoryRow('25. ročník \u2013 2025/2026').queryAllByRole('link')).toHaveLength(0)
    })

    it('should never show a Pozvánka', () => {
      renderCompetition({
        history_events: [
          makeEvent({
            id: 1,
            publication_set: [
              makePublication(11, 0, '/media/publications/lomihlav-25-zadania.pdf'),
              makePublication(14, 3, '/media/publications/lomihlav-25-pozvanka.pdf'),
            ],
          }),
        ],
      })

      expect(getHistoryRow('25. ročník \u2013 2025/2026').getByRole('link', {name: 'Zadania'})).toBeInTheDocument()
      expect(screen.queryByRole('link', {name: 'Pozvánka'})).toBeNull()
    })
  })

  describe('photos', () => {
    it('should link every gallery of an event by its name', () => {
      renderCompetition({
        history_events: [
          makeEvent({
            id: 1,
            galleries: [
              makeGallery(21, 'Fotky', 'https://galeria.strom.sk/lomihlav-25'),
              makeGallery(22, 'Fotky z vyhlásenia', 'https://galeria.strom.sk/lomihlav-25-vyhlasenie'),
            ],
          }),
        ],
      })

      const row = getHistoryRow('25. ročník \u2013 2025/2026')
      expect(row.getByRole('link', {name: 'Fotky'})).toHaveAttribute('href', 'https://galeria.strom.sk/lomihlav-25')
      expect(row.getByRole('link', {name: 'Fotky z vyhlásenia'})).toHaveAttribute(
        'href',
        'https://galeria.strom.sk/lomihlav-25-vyhlasenie',
      )
    })

    it('should show no Fotky link for an event without a gallery', () => {
      renderCompetition({
        history_events: [
          makeEvent({
            id: 1,
            publication_set: [makePublication(11, 0, '/media/publications/lomihlav-25-zadania.pdf')],
          }),
        ],
      })

      const row = getHistoryRow('25. ročník \u2013 2025/2026')
      expect(row.getByRole('link', {name: 'Zadania'})).toBeInTheDocument()
      expect(row.queryByRole('link', {name: 'Fotky'})).toBeNull()
    })
  })

  describe('tábor', () => {
    it('should show only the photos of a past camp, not its publications', () => {
      renderCompetition({
        competition_type: TABOR,
        name: 'Letný tábor',
        history_events: [
          makeEvent({
            id: 1,
            publication_set: [makePublication(11, 0, '/media/publications/tabor-25-zadania.pdf')],
            galleries: [makeGallery(21, 'Fotky', 'https://galeria.strom.sk/tabor-25')],
          }),
        ],
      })

      const row = getHistoryRow('25. ročník \u2013 2025/2026')
      expect(row.getByRole('link', {name: 'Fotky'})).toHaveAttribute('href', 'https://galeria.strom.sk/tabor-25')
      expect(row.queryByRole('link', {name: 'Zadania'})).toBeNull()
    })

    it('should show no Fotky link for a camp without a gallery', () => {
      renderCompetition({
        competition_type: TABOR,
        name: 'Letný tábor',
        history_events: [makeEvent({id: 1})],
      })

      expect(getHistoryRow('25. ročník \u2013 2025/2026').queryAllByRole('link')).toHaveLength(0)
    })
  })

  describe('other competition types', () => {
    it('should show publications when some past event has them', () => {
      renderCompetition({
        competition_type: ROBOTICKA,
        name: 'Robotická súťaž',
        history_events: [
          makeEvent({
            id: 1,
            publication_set: [makePublication(11, 0, '/media/publications/roboticka-25-zadania.pdf')],
          }),
        ],
      })

      expect(getHistoryRow('25. ročník \u2013 2025/2026').getByRole('link', {name: 'Zadania'})).toHaveAttribute(
        'href',
        '/media/publications/roboticka-25-zadania.pdf',
      )
    })

    it('should show only the photos when no past event has publications', () => {
      renderCompetition({
        competition_type: SIFROVACKA,
        name: 'Šifrovačka',
        history_events: [
          makeEvent({
            id: 1,
            galleries: [makeGallery(21, 'Fotky', 'https://galeria.strom.sk/sifrovacka-25')],
          }),
        ],
      })

      // hidden: true also counts the invisible placeholders of missing publications, which would leave
      // empty Zadania, Brožúra and Poradie columns next to Fotky on sm and up
      const links = getHistoryRow('25. ročník \u2013 2025/2026').getAllByRole('link', {hidden: true})
      expect(links).toHaveLength(1)
      expect(links[0]).toHaveTextContent('Fotky')
    })
  })

  describe('titles', () => {
    it('should title a past event by its ročník, school year and additional name', () => {
      renderCompetition({
        history_events: [
          makeEvent({id: 1, year: 25, school_year: '2025/2026', additional_name: 'Prešovský'}),
          makeEvent({id: 2, year: 24, school_year: '2024/2025'}),
        ],
      })

      expect(screen.getByRole('heading', {name: '25. ročník \u2013 2025/2026 (Prešovský)'})).toBeInTheDocument()
      expect(screen.getByRole('heading', {name: '24. ročník \u2013 2024/2025'})).toBeInTheDocument()
    })

    it('should title a past TMM by the competition name instead of a ročník', () => {
      renderCompetition({
        id: 7,
        name: 'TMM',
        slug: 'tmm',
        history_events: [makeEvent({id: 1, year: 2025, school_year: '2025/2026'})],
      })

      expect(screen.getByRole('heading', {name: 'TMM \u2013 2025/2026'})).toBeInTheDocument()
    })
  })

  describe('Zobraziť staršie', () => {
    it('should show the 15 newest events and the older ones after Zobraziť staršie', async () => {
      const user = userEvent.setup()
      renderCompetition({history_events: makeEvents(16)})

      expect(queryTitles()).toHaveLength(15)
      expect(screen.getByText('2. ročník')).toBeInTheDocument()
      expect(screen.queryByText('1. ročník')).toBeNull()

      await user.click(screen.getByRole('button', {name: 'Zobraziť staršie'}))

      expect(queryTitles()).toHaveLength(16)
      expect(screen.getByText('1. ročník')).toBeInTheDocument()
      expect(screen.queryByRole('button', {name: 'Zobraziť staršie'})).toBeNull()
    })

    it('should show no Zobraziť staršie for 15 events', () => {
      renderCompetition({history_events: makeEvents(15)})

      expect(queryTitles()).toHaveLength(15)
      expect(screen.queryByRole('button', {name: 'Zobraziť staršie'})).toBeNull()
    })
  })

  describe('seminár', () => {
    const seminar = {
      competition_type: SEMINAR,
      name: 'STROM',
      slug: 'strom',
      history_events: [makeEvent({id: 1, year: 47}), makeEvent({id: 2, year: 46, school_year: '2024/2025'})],
    } satisfies Partial<Competition>

    it('should link the past years of a seminar to its archive', () => {
      renderCompetition(seminar)

      expect(screen.getByRole('link', {name: 'Minulé ročníky'})).toHaveAttribute('href', '/strom/archiv')
    })

    it('should not list the past years of a seminar on its page', () => {
      renderCompetition(seminar)

      expect(screen.queryByRole('heading', {name: '47. ročník \u2013 2025/2026'})).toBeNull()
      expect(screen.queryByRole('heading', {name: '46. ročník \u2013 2024/2025'})).toBeNull()
    })
  })
})
