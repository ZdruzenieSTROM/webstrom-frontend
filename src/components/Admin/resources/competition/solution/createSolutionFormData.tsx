import {appendFileField, FileInputValue} from '@/components/Admin/custom/file-handling/appendFileField'
import {Solution} from '@/types/api/competition'

export const createSolutionFormData = ({
  solution,
  corrected_solution,
  ...data
}: Omit<Solution, 'solution' | 'corrected_solution' | 'late_tag'> & {
  solution?: FileInputValue
  corrected_solution?: FileInputValue
  // `late_tag` pri create/update je len IDcko tagu, nie objekt
  late_tag?: number
}) => {
  const formData = new FormData()
  appendFileField(formData, 'solution', solution)
  appendFileField(formData, 'corrected_solution', corrected_solution)
  for (const [key, value] of Object.entries(data)) {
    // dolezity explicitny check, kedze `if (value)` by zabranil updatnut boolean na `false`
    if (value != null) formData.append(key, value.toString())
  }

  return formData
}
