import {Stack, SxProps, Theme, Typography} from '@mui/material'
import {useRouter} from 'next/router'
import {FC, useState} from 'react'

import {ArchiveButton, ArchiveRow} from '@/components/Archive/ArchiveRow'
import {Button} from '@/components/Clickable/Button'
import {Link} from '@/components/Clickable/Link'
import {Competition, Event, PublicationTypes} from '@/types/api/competition'

import {UpcomingOrCurrentEventInfo} from './UpcomingOrCurrentEventInfo'

type OurCompetition = Omit<Competition, 'history_events'> & {history_events: Event[]}

type CompetitionPageProps = {
  competition: OurCompetition
}

const VISIBLE_HISTORY_EVENTS = 15

// Labels are the publication type names, as on BE (type 2 is Brožúra: problems with solutions).
// Rendered left to right, so the history columns read Poradie, Brožúra, Zadania from the right edge
const HISTORY_PUBLICATIONS = [
  {type: PublicationTypes.PROBLEMS, kind: 'problems'},
  {type: PublicationTypes.SOLUTIONS, kind: 'solutions'},
  {type: PublicationTypes.RESULTS, kind: 'results'},
] as const

// Competition type ids are fixed by a BE fixture, identical on prod and test
const SEMINAR_TYPE_IDS = [0] // 0 seminár
const SUTAZ_TYPE_IDS = [1] // 1 súťaž (Jednodňová tímová súťaž)
const TABOR_TYPE_IDS = [2] // 2 tábor

// Competitions whose event `year` is not a ročník, so the history title shows only the school year
const NO_YEAR_COMPETITION_IDS = new Set([7]) // 7 TMM: `year` holds the calendar year, the ročník is unknown

// table: Zadania, Brožúra and Poradie columns with empty space for a missing file on sm and up (none on xs)
// photosOnly: no publications, an event without a gallery shows only its title
// In both modes Fotky is one button per gallery, nothing when the event has no gallery
type HistoryMode = 'table' | 'photosOnly'

const getPublication = (event: Event, publicationType: number) => {
  return event.publication_set.find((publication) => publication.publication_type === publicationType)
}

const isCompetitionType = (competitionTypeId: number | undefined, ids: number[]) =>
  competitionTypeId !== undefined && ids.includes(competitionTypeId)

const getHistoryMode = (competitionTypeId: number | undefined, historyEvents: Event[]): HistoryMode => {
  if (isCompetitionType(competitionTypeId, SUTAZ_TYPE_IDS)) return 'table'
  if (isCompetitionType(competitionTypeId, TABOR_TYPE_IDS)) return 'photosOnly'

  // Other types decide by their data: 3 šifrovačka, 4 súťaž (Robotická tímová súťaž) and 5 súťaž (Individuálna
  // online súťaž) have no history data yet. Seminár (0) never gets here, its history is not rendered (see isSeminar)
  const hasPublications = historyEvents.some((event) =>
    HISTORY_PUBLICATIONS.some(({type}) => getPublication(event, type.id)),
  )
  return hasPublications ? 'table' : 'photosOnly'
}

// e.g. "22. ročník \u2013 2023/2024 (Prešovský)", same separator as /archiv year headings.
// Without a ročník (showYear false) e.g. "TMM \u2013 2025/2026"
const getHistoryTitle = (event: Event, competitionName: string, showYear: boolean) => {
  const yearLabel = showYear
    ? [event.year === null ? null : `${event.year}. ročník`, event.school_year].filter(Boolean).join(' \u2013 ')
    : event.school_year && `${competitionName} \u2013 ${event.school_year}`

  if (!yearLabel) return event.additional_name || competitionName

  return event.additional_name ? `${yearLabel} (${event.additional_name})` : yearLabel
}

// On mobile every group gets its own right aligned line: title, publications, galleries
const historyButtonGroupSx = {flexBasis: {xs: '100%', sm: 'auto'}, justifyContent: 'flex-end'} satisfies SxProps<Theme>

export const CompetitionPage: FC<CompetitionPageProps> = ({
  competition: {
    id,
    slug,
    competition_type,
    name,
    who_can_participate,
    description,
    upcoming_or_current_event,
    history_events,
    rules,
    long_description,
  },
}) => {
  const router = useRouter()
  const detailsLink = long_description && `${router.asPath}/podrobnosti`
  const rulesLink = rules && `${router.asPath}/pravidla`
  const [showAllHistory, setShowAllHistory] = useState<boolean>(false)
  // A seminar keeps its past years in the seminar archive instead of the history list below
  const isSeminar = isCompetitionType(competition_type?.id, SEMINAR_TYPE_IDS)
  // Seminar slugs (strom, matik, malynar) equal the seminar route prefixes
  const seminarArchiveLink = `/${slug}/archiv`
  const historyMode = getHistoryMode(competition_type?.id, history_events)
  const showHistoryYear = !NO_YEAR_COMPETITION_IDS.has(id)
  // history_events come from BE ordered from the newest
  const visibleHistoryEvents = showAllHistory ? history_events : history_events.slice(0, VISIBLE_HISTORY_EVENTS)

  return (
    <Stack gap={5}>
      <Typography variant="body1">
        {description}
        {who_can_participate &&
          competition_type?.short_name === 'tábor' &&
          ` Tábor je určený pre ${who_can_participate}.`}
        {who_can_participate &&
          competition_type?.short_name === 'súťaž' &&
          ` Súťaž je určená pre ${who_can_participate}.`}
        {who_can_participate &&
          competition_type?.short_name === 'seminár' &&
          ` Seminár je určený pre ${who_can_participate}.`}
      </Typography>

      {(detailsLink || rulesLink) && (
        <Stack
          direction="row"
          sx={{
            mt: 0.5,
            gap: 0.5,
            justifyContent: 'end',
          }}
        >
          {detailsLink && (
            <Link variant="button2" href={detailsLink}>
              Podrobnosti
            </Link>
          )}
          {rulesLink && (
            <Link variant="button2" href={rulesLink}>
              Pravidlá
            </Link>
          )}
        </Stack>
      )}

      <Stack gap={2}>
        {upcoming_or_current_event ? (
          <UpcomingOrCurrentEventInfo
            event={upcoming_or_current_event}
            name={name}
            shortName={competition_type?.short_name}
          />
        ) : (
          <Typography variant="body1" sx={{marginTop: 1}}>
            Ďalší ročník aktuálne pripravujeme
          </Typography>
        )}
      </Stack>

      {isSeminar ? (
        <Stack direction="row" justifyContent="flex-end">
          <Link variant="button2" href={seminarArchiveLink}>
            Minulé ročníky
          </Link>
        </Stack>
      ) : (
        <Stack gap={1}>
          {visibleHistoryEvents.map((event) => {
            const publications =
              historyMode === 'table'
                ? HISTORY_PUBLICATIONS.map((publication) => ({
                    ...publication,
                    file: getPublication(event, publication.type.id)?.file,
                  }))
                : []
            const hasPublications = publications.some(({file}) => file)
            const hasGalleries = event.galleries.length > 0
            // An event with galleries but no publications yet (e.g. photos uploaded right after the event) keeps the
            // three placeholders on sm and up, so Fotky stays in its own column instead of moving to the Poradie column.
            // On xs placeholders take no space and every group has its own line, so the all placeholder group is hidden
            // to avoid an empty line
            const showPublications = hasPublications || (historyMode === 'table' && hasGalleries)

            return (
              <ArchiveRow
                key={event.id}
                label={getHistoryTitle(event, name, showHistoryYear)}
                labelVariant="h2"
                sx={{flexWrap: {xs: 'wrap', sm: 'nowrap'}}}
                labelSx={{flex: {xs: '1 1 100%', sm: '0 1 auto'}}}
                // row-reverse: publications stay at the right edge, galleries wrap below them as a whole.
                // On sm and up the gap between the two groups is double the gap between buttons in a group
                buttonsSx={{
                  flexDirection: 'row-reverse',
                  justifyContent: 'flex-start',
                  flex: {xs: '1 1 100%', sm: '1 1 0'},
                  columnGap: {sm: 1},
                }}
              >
                {showPublications && (
                  <Stack
                    direction="row"
                    flexWrap={{xs: 'wrap', sm: 'nowrap'}}
                    gap={0.5}
                    sx={
                      hasPublications
                        ? historyButtonGroupSx
                        : {...historyButtonGroupSx, display: {xs: 'none', sm: 'flex'}}
                    }
                  >
                    {publications.map(({type, kind, file}) => (
                      <ArchiveButton
                        compact
                        key={type.id}
                        kind={kind}
                        label={type.display_name}
                        href={file}
                        placeholder={!file}
                      />
                    ))}
                  </Stack>
                )}
                {hasGalleries && (
                  <Stack direction="row" flexWrap="wrap" gap={0.5} sx={historyButtonGroupSx}>
                    {event.galleries.map((gallery) => (
                      <ArchiveButton
                        compact
                        key={gallery.id}
                        kind="photos"
                        href={gallery.gallery_link}
                        label={gallery.name}
                      />
                    ))}
                  </Stack>
                )}
              </ArchiveRow>
            )
          })}
          {!showAllHistory && history_events.length > VISIBLE_HISTORY_EVENTS && (
            <Stack direction="row" justifyContent="flex-end">
              <Button type="button" variant="button2" onClick={() => setShowAllHistory(true)}>
                Zobraziť staršie
              </Button>
            </Stack>
          )}
        </Stack>
      )}
    </Stack>
  )
}
