import {fromEvent} from 'file-selector'
import {useRef} from 'react'
import {ImageInput, useNotify} from 'react-admin'
import type {DropzoneOptions} from 'react-dropzone'

import {
  convertProblemImagePdf,
  isPdfFile,
  problemImageAccept,
} from '@/components/Admin/custom/file-handling/problemImageFile'
import {MyImageField} from '@/components/Admin/custom/MyImageField'

interface ProblemImageInputProps {
  converting: boolean
  setConverting: (converting: boolean) => void
}

export const ProblemImageInput = ({converting, setConverting}: ProblemImageInputProps) => {
  const notify = useNotify()
  const conversionInProgress = useRef(false)

  const getFilesFromEvent: NonNullable<DropzoneOptions['getFilesFromEvent']> = async (event) => {
    // drag events only preview the files, errors there would notify while hovering
    if (!Array.isArray(event) && event.type !== 'drop' && event.type !== 'change')
      return fromEvent(event).catch(() => [])

    const files = await fromEvent(event).catch((error: unknown) => {
      throw new Error('content.notifications.problem_image.read_error', {cause: error})
    })
    if (conversionInProgress.current) throw new DOMException('Conversion in progress', 'AbortError')
    if (files.length !== 1) throw new Error('content.notifications.problem_image.single_file')

    const [file] = files
    if (!(file instanceof File) || !isPdfFile(file)) return files

    conversionInProgress.current = true
    setConverting(true)
    try {
      return [await convertProblemImagePdf(file)]
    } finally {
      conversionInProgress.current = false
      setConverting(false)
    }
  }

  return (
    <ImageInput
      source="image"
      accept={problemImageAccept}
      helperText={converting ? 'content.helpers.problem_image_converting' : 'content.helpers.problem_image_formats'}
      options={{
        disabled: converting,
        getFilesFromEvent,
        onError: (error) => {
          if (error.name !== 'AbortError') notify(error.message, {type: 'error'})
        },
      }}
      validateFileRemoval={() => {
        if (conversionInProgress.current) throw new Error('Conversion in progress')
        return true
      }}
    >
      <MyImageField />
    </ImageInput>
  )
}
