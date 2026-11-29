import {Stack} from '@mui/material'
import {dehydrate, QueryClient} from '@tanstack/react-query'
import {GetServerSideProps, NextPage} from 'next'

import {commonQueries} from '@/api/commonQueries'
import {PageLayout} from '@/components/PageLayout/PageLayout'
import {ProfileDetail} from '@/components/Profile/ProfileDetail'
import {SemesterHistory} from '@/components/Profile/SemesterHistory'

const Profile: NextPage = () => (
  <PageLayout contentWidth={2} title="Profil">
    <Stack gap={6}>
      <ProfileDetail />
      <SemesterHistory />
    </Stack>
  </PageLayout>
)

export default Profile

export const getServerSideProps: GetServerSideProps = async ({resolvedUrl, req}) => {
  const queryClient = new QueryClient()

  await Promise.all(commonQueries(queryClient, resolvedUrl, req))

  return {
    props: {
      dehydratedState: dehydrate(queryClient),
    },
  }
}
