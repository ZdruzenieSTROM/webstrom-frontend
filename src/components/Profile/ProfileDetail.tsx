import {Box, Stack, Typography} from '@mui/material'
import {FC, Fragment, ReactNode, useState} from 'react'

import {Button} from '@/components/Clickable/Button'
import {Link} from '@/components/Clickable/Link'
import {useProfile} from '@/utils/useProfile'
import {useSeminarInfo} from '@/utils/useSeminarInfo'

import {PasswordChangeDialog} from './PasswordChangeForm'

type ProfileLineInput = {
  label: string
  value: ReactNode
}

// lets a long e-mail wrap after "@" and before "."; not for other values, where "M. R." would break before the dot
const emailWithBreakOpportunities = (text: string) =>
  text.split(/(?=\.)|(?<=@)/).map((part, index) => (
    <Fragment key={index}>
      {index > 0 && <wbr />}
      {part}
    </Fragment>
  ))

// label above value on phones, label and value as grid cells from `sm` up
const ProfileLine: FC<ProfileLineInput> = ({label, value}) => {
  return (
    <Box sx={{display: {xs: 'flex', sm: 'contents'}, flexDirection: 'column', gap: 0.5}}>
      <Typography variant="h2" component="span">
        {label}
      </Typography>
      <Typography
        variant="h2"
        fontStyle="normal"
        fontWeight="400"
        textTransform="none"
        component="span"
        sx={{minWidth: 0, overflowWrap: 'anywhere'}}
      >
        {value}
      </Typography>
    </Box>
  )
}

export const ProfileDetail: FC = () => {
  const {seminar} = useSeminarInfo()

  const [openPasswordDialog, setOpenPasswordDialog] = useState(false)

  const toggleOpenPasswordDialog = () => {
    setOpenPasswordDialog((prev) => !prev)
  }

  const {profile} = useProfile()

  return (
    <Stack>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {xs: 'minmax(0, 1fr)', sm: 'max-content minmax(0, 1fr)'},
          columnGap: 2,
          rowGap: {xs: 3, sm: 4},
        }}
      >
        <ProfileLine label={'meno'} value={profile?.first_name || '-'} />
        <ProfileLine label={'priezvisko'} value={profile?.last_name || '-'} />
        <ProfileLine label={'e-mail'} value={profile?.email ? emailWithBreakOpportunities(profile.email) : '-'} />
        <ProfileLine label={'škola'} value={profile?.school.verbose_name || '-'} />
        <ProfileLine label={'ročník'} value={profile?.grade_name || '-'} />
        <ProfileLine label={'tel. č.'} value={profile?.phone || '-'} />
        <ProfileLine label={'tel. č. na rodiča'} value={profile?.parent_phone || '-'} />
      </Box>
      <Stack direction="row" justifyContent="flex-end" mt={3} gap={4}>
        <Link variant="button2" href={`/${seminar}/profil/uprava`}>
          Upraviť údaje
        </Link>
        <Button variant="button2" onClick={toggleOpenPasswordDialog}>
          Zmeniť heslo
        </Button>
      </Stack>
      <PasswordChangeDialog open={openPasswordDialog} close={toggleOpenPasswordDialog} />
    </Stack>
  )
}
