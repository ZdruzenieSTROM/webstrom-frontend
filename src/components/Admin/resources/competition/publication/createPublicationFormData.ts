// approach based on: https://marmelab.com/react-admin/DataProviders.html#handling-file-uploads

import {appendFileField, FileInputValue} from '@/components/Admin/custom/file-handling/appendFileField'
import {Publication} from '@/types/api/competition'

// takisto urobene zmeny v RA dataProvideri
export const createPublicationFormData = ({
  file,
  ...data
}: Omit<Publication, 'file'> & {
  file?: FileInputValue
}) => {
  const formData = new FormData()
  appendFileField(formData, 'file', file)
  for (const [key, value] of Object.entries(data)) {
    if (value != null) {
      formData.append(key, value.toString())
    }
  }

  return formData
}
