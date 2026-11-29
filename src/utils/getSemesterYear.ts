import {Semester} from '@/types/api/competition'

export const getSemesterYear = (semester: Pick<Semester, 'year'>) => `${semester.year}. ročník`
