import {Box, Drawer, Stack, Theme, useMediaQuery} from '@mui/material'
import {useQuery} from '@tanstack/react-query'
import {useRouter} from 'next/router'
import {FC, useEffect, useState} from 'react'

import {apiOptions} from '@/api/api'
import {Link} from '@/components/Clickable/Link'
import {CloseButton} from '@/components/CloseButton/CloseButton'
import {Loading} from '@/components/Loading/Loading'
import Menu from '@/svg/menu.svg'
import {colors} from '@/theme/colors'
import {useHasPermissions} from '@/utils/useHasPermissions'
import {useSeminarInfo} from '@/utils/useSeminarInfo'

import {BottomButtons} from './BottomButtons'

export const MenuMain: FC = () => {
  const {seminar, seminarId} = useSeminarInfo()

  const {hasPermissions, isSuperuser} = useHasPermissions()

  const [isVisible, setIsVisible] = useState(false)
  const toggleMenu = () => setIsVisible((currentIsVisible) => !currentIsVisible)
  const closeMenu = () => setIsVisible(false)

  const fullWidthMenu = useMediaQuery<Theme>((theme) => theme.breakpoints.down('md'))
  useEffect(() => {
    if (fullWidthMenu) setIsVisible(false)
  }, [fullWidthMenu])

  // Inspired by https://nextjs.org/docs/pages/api-reference/functions/use-router#routerevents
  const router = useRouter()
  useEffect(() => {
    const handleRouteChange = () => {
      if (fullWidthMenu) setIsVisible(false)
    }

    router.events.on('routeChangeComplete', handleRouteChange)

    return () => {
      router.events.off('routeChangeComplete', handleRouteChange)
    }
  }, [router, fullWidthMenu])

  const {data: menuItemsData, isLoading: menuItemsIsLoading} = useQuery(
    apiOptions.cms.menuItem.onSite(seminarId, 'menu'),
  )
  const menuItems = menuItemsData ?? []

  const lg = useMediaQuery<Theme>((theme) => theme.breakpoints.up('lg'))
  const iconSize = lg ? 34 : 24

  const constructUrl = (url: string) => {
    // `url` z databazy z menu item
    // je vo formate `/poradie/` alebo `/akcie/matboj/`
    // kedy sa odkazuje na podstranku v ramci daneho seminara
    // alebo https://domain.com alebo www.domain.com
    // v pripade externeho linku kedy presmerujeme priamo na dany link.
    if (url.startsWith('http') || url.startsWith('www')) {
      return url
    }

    if (!url.startsWith('/')) {
      url = `/${url}`
    }

    return `/${seminar}${url}`
  }

  return (
    <>
      {!isVisible && (
        <Box
          sx={{cursor: 'pointer', padding: 0.5, '&:hover': {color: colors.white, background: colors.black}}}
          onClick={toggleMenu}
        >
          <Menu width={iconSize} height={iconSize} />
        </Box>
      )}
      <Drawer
        open={isVisible}
        // Escape (temporary variant only) - always close, a toggle could reopen the menu
        onClose={closeMenu}
        // desktop: persistent, sits on the same layer as other content, the page next to the menu stays scrollable.
        // mobile: the menu covers the whole screen, so temporary (MUI Modal) locks the page scroll underneath,
        // otherwise scrolling the menu scrolls the page (and on Android hides the URL bar and shows the page below)
        variant={fullWidthMenu ? 'temporary' : 'persistent'}
        // keep the closed temporary menu in the DOM like the persistent one (links stay in the page,
        // faster opening on mobile, as in MUI's responsive drawer demo); the scroll lock still applies only while open
        slotProps={{root: {keepMounted: true}}}
        // temporary has elevation 16 by default, keep the flat look of persistent
        elevation={0}
        anchor="top"
        hideBackdrop
        sx={{
          // we want a full-height left drawer to appear from the top. MUI Drawer doesn't
          // support this out of the box, so we use a top-anchored drawer with some position
          // args manually unset/zeroed here
          bottom: 'unset',
          right: 'unset',
          '& .MuiDrawer-paper': {
            backgroundColor: colors.black,
            right: 'unset',
            bottom: 0,
            width: {xs: '100%', md: '25%'},
            // a long menu (with admin items) scrolls inside the drawer, not the page
            overscrollBehavior: 'contain',
          },
        }}
      >
        <Box flexGrow={1}>
          <CloseButton
            size={iconSize}
            onClick={toggleMenu}
            sx={{
              position: 'absolute',
              top: 24,
              left: {xs: 'auto', md: 24},
              right: {xs: 24, md: 'auto'},
            }}
          />
          {menuItemsIsLoading && (
            <Box sx={{position: 'absolute', top: '50%', left: 0, right: 0, color: colors.white}}>
              <Loading />
            </Box>
          )}
          <Stack sx={{mt: {xs: 10, md: '164px', lg: '185px', xl: '221px'}}}>
            {menuItems.map(({id, caption, url}) => (
              <MenuMainItem key={id} caption={caption} url={constructUrl(url)} />
            ))}
          </Stack>
          {hasPermissions && (
            <>
              <Box sx={{my: 4, mx: 2, borderBottom: '6px dashed white'}} />
              <Stack>
                <MenuMainItem caption="Opravovanie" url={`/${seminar}/admin/opravovanie/`} />
                <MenuMainItem caption="Admin" url="/admin" />
                {isSuperuser && <MenuMainItem caption="Django Admin" url="/django-admin" />}
              </Stack>
            </>
          )}
        </Box>
        <BottomButtons />
      </Drawer>
    </>
  )
}

const MenuMainItem: FC<{caption: string; url: string}> = ({caption, url}) => {
  const router = useRouter()
  // pre routy, kde by `pathname` vratilo napr. `/matik/poradie/[[...params]]`,
  // `asPath` vrati URL ako v browseri, teda `/matik/poradie` alebo `/matik/poradie/44/leto/2`
  // potrebne koncove lomitko pre porovnanie s URLkami z BE
  const pathWithSlash = `${router.asPath}/`

  const urlArray = url.split('/')

  const active =
    urlArray.length === 3 && urlArray[0] === '' && urlArray[2] === ''
      ? // riesi case ked url je napr. /strom/ a teda nestaci porovnanie so .startsWith
        // urlArray je tak v tvare ['', 'strom', ''] co overuje dlzka 3 a zaciatok/koniec ako ''
        pathWithSlash === url
      : pathWithSlash.startsWith(url)

  return (
    <Link
      variant="button1"
      href={url}
      invertColors
      active={active}
      sx={{
        justifyContent: 'center',
        // tazko povedat z dizajnu, cele je to nastavene nejak aby bolo dobre
        py: '4px',
        px: '8px',
      }}
    >
      {caption}
    </Link>
  )
}
