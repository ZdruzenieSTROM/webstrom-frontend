import {Stack, Typography} from '@mui/material'
import Image from 'next/image'
import {FC} from 'react'

import {Markdown} from '../Markdown/Markdown'

type ProblemContentProps = {
  order: number | string
  text: string
  image?: string | null
}

export const ProblemContent: FC<ProblemContentProps> = ({order, text, image}) => (
  <>
    <Typography variant="h3">{order}. ÚLOHA</Typography>
    <Markdown content={text} />
    {image && (
      <Stack
        alignItems="center"
        // maxHeight lives here, not in the inline style of the image, so that print can override it
        sx={{breakInside: 'avoid', '& img': {maxHeight: '50vh', '@media print': {maxHeight: '8cm'}}}}
      >
        <Image
          // lazy images may be missing in the print preview
          loading="eager"
          src={image}
          alt={`Obrázok - ${order} úloha`}
          style={{
            width: 'auto',
            height: 'auto',
            minHeight: '3rem',
            minWidth: '3rem',
            marginTop: '1rem',
          }}
          // width/height dava len nieco vediet nextu, ale realne sa to styluje stylmi vyssie
          width={800}
          height={800}
        />
      </Stack>
    )}
  </>
)
