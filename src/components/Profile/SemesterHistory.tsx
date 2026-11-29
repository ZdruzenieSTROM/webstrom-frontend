import {Stack, Typography} from '@mui/material'
import {useQuery} from '@tanstack/react-query'
import {FC} from 'react'

import {apiOptions} from '@/api/api'
import {ArchiveButton} from '@/components/Archive/ArchiveRow'
import {colors} from '@/theme/colors'
import {EventRegistration, Semester} from '@/types/api/competition'
import {getSemesterYear} from '@/utils/getSemesterYear'
import {getSeasonLabel, getSemesterProblemsUrl, getSemesterResultsUrl} from '@/utils/semesterUrls'
import {useProfile} from '@/utils/useProfile'
import {Seminar, SeminarId, seminarIds, seminarIdToName, seminarTitle, useSeminarInfo} from '@/utils/useSeminarInfo'

export type SeminarSemesters = {
  seminar: Seminar
  semesters: Semester[]
}

// Semesters the user registered for, grouped by seminar: the current seminar first, then the others in the usual
// order, only seminars with at least one semester. Newest semester first within a seminar (by ročník and season).
// Semester is an Event (multi-table inheritance), so registration.event is the semester id, unique across seminars.
export const getSemesterHistory = (
  registrations: EventRegistration[],
  semesterList: Semester[],
  currentSeminarId: SeminarId,
): SeminarSemesters[] => {
  const registeredEventIds = new Set(registrations.map((registration) => registration.event))
  const participated = semesterList.filter((semester) => registeredEventIds.has(semester.id))
  const seminarOrder = [currentSeminarId, ...seminarIds.filter((id) => id !== currentSeminarId)]

  return seminarOrder
    .map((seminarId) => ({
      seminar: seminarIdToName[seminarId],
      semesters: participated
        .filter((semester) => semester.competition === seminarId)
        // by ročník, then letný (season_code 1) above zimný (0); not by start date, which can be off in the data
        .toSorted((left, right) => right.year - left.year || right.season_code - left.season_code),
    }))
    .filter((group) => group.semesters.length > 0)
}

// e.g. 44. ročník, 2019/2020, zimný semester, joined by an en dash and parentheses
const getSemesterLabel = (semester: Semester) =>
  `${getSemesterYear(semester)} \u2013 ${semester.school_year} (${getSeasonLabel(semester.season_code)})`

export const SemesterHistory: FC = () => {
  const {seminarId} = useSeminarInfo()
  const {profile} = useProfile()

  const registrationsQuery = useQuery({
    ...apiOptions.competition.eventRegistration.my(),
    enabled: profile != null,
  })
  const semestersQuery = useQuery({
    ...apiOptions.competition.semesterList(),
    enabled: profile != null,
  })

  // nothing while loading or on error
  if (!registrationsQuery.isSuccess || !semestersQuery.isSuccess) return null

  const history = getSemesterHistory(registrationsQuery.data, semestersQuery.data, seminarId)

  return (
    <Stack gap={2}>
      {/* h1 look, h2 element: the page title "Profil" is the h1 */}
      <Typography variant="h1" component="h2">
        História semestrov
      </Typography>
      {history.length === 0 ? (
        <Typography>Zatiaľ nemáš za sebou žiadny semester.</Typography>
      ) : (
        history.map(({seminar, semesters}) => (
          <Stack key={seminar} gap={1}>
            {/* same look as the section heading, h3 for the document outline */}
            <Typography variant="h2" component="h3">
              {seminarTitle[seminar]}
            </Typography>
            <Stack gap={1}>
              {semesters.map((semester) => (
                <SemesterRow key={semester.id} seminar={seminar} semester={semester} />
              ))}
            </Stack>
          </Stack>
        ))
      )}
    </Stack>
  )
}

// label in h3 like the rows of the archive. Phones: the label, then the button pair on its own line, right-aligned.
// From sm up: one row, the label takes the free space (and wraps if it must), so the buttons line up in one column
// in every row instead of each row wrapping on its own
const SemesterRow: FC<{seminar: Seminar; semester: Semester}> = ({seminar, semester}) => {
  // without series the route would fall back to the current semester, so no buttons
  const hasSeries = semester.series_set.length > 0

  return (
    <Stack
      // ArchiveButton's hover colours key off this class
      className="archive-row"
      direction={{xs: 'column', sm: 'row'}}
      alignItems={{xs: 'stretch', sm: 'baseline'}}
      columnGap={2}
      rowGap={0.5}
      sx={{px: 1, py: 0.5, '&:hover': {bgcolor: colors.black, color: colors.white}}}
    >
      <Typography variant="h3" component="span" sx={{flex: 1, minWidth: 0}}>
        {getSemesterLabel(semester)}
      </Typography>
      {hasSeries && (
        <Stack direction="row" gap={0.5} sx={{flexShrink: 0, alignSelf: {xs: 'flex-end', sm: 'auto'}}}>
          <ArchiveButton
            kind="problems"
            label="Zadania a riešenia"
            compact
            href={getSemesterProblemsUrl(seminar, semester)}
          />
          <ArchiveButton kind="results" compact href={getSemesterResultsUrl(seminar, semester)} />
        </Stack>
      )}
    </Stack>
  )
}
