import {Stack, Typography} from '@mui/material'
import {useQuery} from '@tanstack/react-query'
import {FC} from 'react'

import {apiOptions} from '@/api/api'
import {ArchiveButton, ArchiveRow} from '@/components/Archive/ArchiveRow'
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
// order, only seminars with at least one semester. Newest semester first within a seminar.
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
        .toSorted((left, right) => right.start.localeCompare(left.start)),
    }))
    .filter((group) => group.semesters.length > 0)
}

const getSemesterLabel = (semester: Semester) =>
  `${getSemesterYear(semester)} \u2013 ${semester.school_year} \u2013 ${getSeasonLabel(semester.season_code)}`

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
      <Typography variant="h2">História semestrov</Typography>
      {history.length === 0 ? (
        <Typography>Zatiaľ nemáš za sebou žiadny semester.</Typography>
      ) : (
        history.map(({seminar, semesters}) => (
          <Stack key={seminar} gap={1}>
            <Typography variant="h3">{seminarTitle[seminar]}</Typography>
            <Stack>
              {semesters.map((semester) => {
                // without series the route would fall back to the current semester
                const hasSeries = semester.series_set.length > 0

                return (
                  <ArchiveRow
                    key={semester.id}
                    label={getSemesterLabel(semester)}
                    labelVariant="body1"
                    // body1 is justified in the theme: a label that still wraps would get wide gaps
                    labelSx={{textAlign: 'left'}}
                    // phone: label on its own line, buttons on the next, instead of both sides wrapping
                    sx={{flexDirection: {xs: 'column', sm: 'row'}}}
                    buttonsSx={{alignSelf: {xs: 'flex-end', sm: 'auto'}}}
                  >
                    <ArchiveButton
                      kind="problems"
                      label="Zadania a riešenia"
                      compact
                      href={hasSeries ? getSemesterProblemsUrl(seminar, semester) : undefined}
                    />
                    <ArchiveButton
                      kind="results"
                      compact
                      href={hasSeries ? getSemesterResultsUrl(seminar, semester) : undefined}
                    />
                  </ArchiveRow>
                )
              })}
            </Stack>
          </Stack>
        ))
      )}
    </Stack>
  )
}
