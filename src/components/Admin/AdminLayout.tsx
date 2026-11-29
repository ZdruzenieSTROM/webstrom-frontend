import {Home, Logout} from '@mui/icons-material'
import {Button, Stack, Typography} from '@mui/material'
import {ReactQueryDevtools} from '@tanstack/react-query-devtools'
import {FC, PropsWithChildren} from 'react'
import {AppBar, Layout, ToggleThemeButton, useLogout, useTranslate} from 'react-admin'

const AppMenuBar = () => {
  const logout = useLogout()
  const translate = useTranslate()
  return (
    <AppBar
      userMenu={false}
      position="fixed"
      toolbar={
        <Stack gap={2} direction="row">
          <Button color="inherit" href="/strom">
            <Stack gap={1} direction="row">
              <Home />
              <Typography variant="body1">{translate('controls.back_home')}</Typography>
            </Stack>
          </Button>

          <ToggleThemeButton />

          <Button color="inherit" onClick={() => logout()}>
            <Stack gap={1} direction="row">
              <Logout />
              <Typography variant="body1">{translate('controls.logout')}</Typography>
            </Stack>
          </Button>
        </Stack>
      }
    />
  )
}

export const AdminLayout: FC<PropsWithChildren> = ({children}) => (
  <Layout appBar={AppMenuBar}>
    {children}
    <ReactQueryDevtools />
  </Layout>
)
