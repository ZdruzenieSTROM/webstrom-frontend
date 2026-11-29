import {Semester} from '@/types/api/competition'

export const getSemesterName = (semester: Pick<Semester, 'season_code'>) =>
  `${semester.season_code === 0 ? 'zimný' : 'letný'} ${' semester'}`
