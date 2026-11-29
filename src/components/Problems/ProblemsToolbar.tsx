import {Stack} from '@mui/material'
import {FC} from 'react'

import {Button} from '@/components/Clickable/Button'
import {Link} from '@/components/Clickable/Link'

type ProblemsToolbarProps = {
  rulesOrResults: {label: string; href: string}
  magazineUrl?: string
  canPrint: boolean
}

export const ProblemsToolbar: FC<ProblemsToolbarProps> = ({rulesOrResults, magazineUrl, canPrint}) => (
  <Stack direction="row" gap={{xs: 1, sm: 2}} flexWrap="wrap" justifyContent="end" ml="auto">
    <Link variant="button2" href={rulesOrResults.href}>
      {rulesOrResults.label}
    </Link>
    {magazineUrl && (
      <Link variant="button2" href={magazineUrl}>
        Časopis
      </Link>
    )}
    {canPrint && (
      <Button variant="button2" onClick={() => window.print()}>
        Vytlačiť
      </Button>
    )}
  </Stack>
)
