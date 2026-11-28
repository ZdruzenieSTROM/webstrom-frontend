import {Accept} from '@/utils/dropzoneAccept'

export const problemImageAccept = {...Accept.Image, ...Accept.Pdf}

export const isPdfFile = (file: File) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name)

export const convertProblemImagePdf = async (file: File) => {
  try {
    const {renderPdfAsPng} = await import('@/utils/renderPdfAsPng')
    const image = await renderPdfAsPng(file)
    if (image) return image
  } catch (error) {
    throw new Error('content.notifications.problem_image.conversion_error', {cause: error})
  }
  throw new Error('content.notifications.problem_image.single_page')
}
