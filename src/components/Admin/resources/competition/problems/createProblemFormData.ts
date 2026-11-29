// approach based on: https://marmelab.com/react-admin/DataProviders.html#handling-file-uploads

import {appendFileField, FileInputValue} from '@/components/Admin/custom/file-handling/appendFileField'
import {Problem} from '@/types/api/competition'

// takisto urobene zmeny v RA dataProvideri
export const createProblemFormData = ({
  image,
  solution_pdf,
  // we never update `submitted` field in Admin
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  submitted,
  ...data
}: Omit<Problem, 'image' | 'solution'> & {
  image?: FileInputValue
  solution_pdf?: FileInputValue
}) => {
  const formData = new FormData()
  appendFileField(formData, 'image', image)
  appendFileField(formData, 'solution_pdf', solution_pdf)
  for (const [key, value] of Object.entries(data)) {
    // dolezity explicitny check, kedze `if (value)` by zabranil updatnut boolean na `false`
    if (value != null) formData.append(key, value.toString())
  }

  return formData
}
