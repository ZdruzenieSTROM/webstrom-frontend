import {Box, Grid, Stack, SxProps} from '@mui/material'
import Head from 'next/head'
import {useRouter} from 'next/router'
import {FC, ReactNode} from 'react'

import {colors} from '@/theme/colors'
import {removeTrailingSlash} from '@/utils/trailingSlash'
import {seminarTitle, useSeminarInfo} from '@/utils/useSeminarInfo'

import {Footer} from './Footer/Footer'
import {StromLogo} from './StromLogo/StromLogo'
import {TopGrid} from './TopGrid/TopGrid'

type PageLayoutProps = {
  contentWidth?: number
  title?: string
  subtitle?: string
  bannerMessages?: string[]
  children: ReactNode
  sx?: SxProps
}

// pre pouzitie len na seminarovych strankach a podstrankach - `/matik(/*)`
// ked budeme potrebovat top-level stranky ako `/ina-stranka`, budeme musiet upravit, ako sa pracuje s `useSeminarInfo`
export const PageLayout: FC<PageLayoutProps> = ({
  contentWidth = 2,
  title = '',
  subtitle,
  bannerMessages,
  children,
  sx,
}) => {
  const router = useRouter()
  const {seminar} = useSeminarInfo()
  const combinedTitle = subtitle ? `${subtitle} - ${title}` : title
  const browserTitlePrefix = combinedTitle && `${combinedTitle} | `
  const browserTitle = `${browserTitlePrefix}${seminarTitle[seminar]}`
  const description = `${seminarTitle[seminar]} - korešpondenčný seminár`
  const shareImagePath = '/og/strom-share.png'
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://strom.sk').replace(/\/$/, '')
  const canonicalPath = removeTrailingSlash(router.asPath.split('#')[0].split('?')[0] || '/')
  const canonicalUrl = `${siteUrl}${canonicalPath}`
  const shareImageUrl = `${siteUrl}${shareImagePath}`
  const horizontalContentPadding = {xs: 4, md: 8, lg: 12}

  return (
    <>
      <Head>
        {/* mali sme tu pred zmenou warning, musi to byt jeden text child: `A title element received an array with more than 1 element as children.` */}
        <title>{browserTitle}</title>
        <meta name="description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={seminarTitle[seminar]} />
        <meta property="og:title" content={browserTitle} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content={shareImageUrl} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={`${seminarTitle[seminar]} logo`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={browserTitle} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={shareImageUrl} />
        <link rel="canonical" href={canonicalUrl} />
      </Head>
      <Stack sx={{minHeight: '100dvh', backgroundColor: colors.white, '@media print': {minHeight: 'auto'}}}>
        <TopGrid title={title} subtitle={subtitle} bannerMessages={bannerMessages} />
        <Stack sx={{flex: 1}}>
          <Box
            sx={{
              display: {xs: 'none', md: 'block'},
              pt: horizontalContentPadding,
              position: 'fixed',
              width: '25%',
              // fixed element would repeat on every printed page
              displayPrint: 'none',
            }}
          >
            <StromLogo />
          </Box>

          <Grid container sx={{flex: 1}}>
            <Grid
              offset={{xs: 0, md: 3}}
              size={{xs: 12, md: contentWidth * 3}}
              sx={{
                py: horizontalContentPadding,
                px: 2,
                ...sx,
                // v server-renderi bol v consoli warning, ale first-child je tu asi uplne v pohode selector :D
                // https://github.com/emotion-js/emotion/issues/1105#issuecomment-557726922
                '> :first-child /* emotion-disable-server-rendering-unsafe-selector-warning-please-do-not-use-this-the-warning-exists-for-a-reason */':
                  {mt: 0, pt: 0},
                // print uses the whole page width, without the offset and the screen paddings
                '@media print': {marginLeft: 0, width: '100%', maxWidth: '100%', flexBasis: '100%', py: 0, px: 0},
              }}
            >
              {children}
            </Grid>
          </Grid>
        </Stack>

        <Box sx={{displayPrint: 'none'}}>
          <Footer />
        </Box>
      </Stack>
    </>
  )
}
