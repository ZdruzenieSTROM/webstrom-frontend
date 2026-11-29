import {Semester} from '@/types/api/competition'

import {Seminar} from './useSeminarInfo'

export const getSeasonSlug = (seasonCode: number) => {
  return seasonCode === 0 ? 'zima' : 'leto'
}

export const getSeasonLabel = (seasonCode: number) => {
  return seasonCode === 0 ? 'zimný semester' : 'letný semester'
}

// opens the first series of the semester (see getIdsFromUrl in useDataFromURL.tsx)
export const getSemesterProblemsUrl = (seminar: Seminar, semester: Pick<Semester, 'year' | 'season_code'>) => {
  return `/${seminar}/zadania/${semester.year}/${getSeasonSlug(semester.season_code)}`
}

export const getSemesterResultsUrl = (seminar: Seminar, semester: Pick<Semester, 'year' | 'season_code'>) => {
  return `/${seminar}/poradie/${semester.year}/${getSeasonSlug(semester.season_code)}`
}
