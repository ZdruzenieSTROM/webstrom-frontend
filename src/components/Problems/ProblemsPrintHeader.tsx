import {Stack, Typography} from '@mui/material'
import {FC} from 'react'

import {Semester, SeriesWithProblems} from '@/types/api/competition'
import {formatDateTimeWithSeconds} from '@/utils/formatDate'
import {getSemesterName} from '@/utils/getSemesterName'
import {getSemesterYear} from '@/utils/getSemesterYear'
import {getSeriesName} from '@/utils/getSeriesName'
import {Seminar, seminarTitle} from '@/utils/useSeminarInfo'

type ProblemsPrintHeaderProps = {
  seminar: Seminar
  semester: Pick<Semester, 'year' | 'season_code'>
  series: Pick<SeriesWithProblems, 'order' | 'deadline'>
}

// shown only in print, replaces the page title and the banner hidden by PageLayout
export const ProblemsPrintHeader: FC<ProblemsPrintHeaderProps> = ({seminar, semester, series}) => (
  // MUI has `displayPrint` but no `displayScreen`: hide by default, show in print
  <Stack sx={{display: 'none', displayPrint: 'flex'}}>
    <Typography variant="h2" component="span">
      {seminarTitle[seminar]} - {getSemesterYear(semester)}, {getSemesterName(semester)}
    </Typography>
    <Typography variant="h1" component="span">
      {getSeriesName(series)}
    </Typography>
    <Typography variant="body1">Termín: {formatDateTimeWithSeconds(series.deadline)}</Typography>
  </Stack>
)
