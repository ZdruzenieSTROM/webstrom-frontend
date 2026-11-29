import {Typography} from '@mui/material'
import {FC} from 'react'

import {formatDateTimeWithSeconds} from '@/utils/formatDate'

type ProblemsPrintHeaderProps = {
  deadline: string
}

// shown only in print: the title row of TopGrid prints the seminar, semester and series,
// the deadline lives in the banner, which print hides
export const ProblemsPrintHeader: FC<ProblemsPrintHeaderProps> = ({deadline}) => (
  // MUI has `displayPrint` but no `displayScreen`: hide by default, show in print
  <Typography variant="body1" sx={{display: 'none', displayPrint: 'block'}}>
    Termín: {formatDateTimeWithSeconds(deadline)}
  </Typography>
)
