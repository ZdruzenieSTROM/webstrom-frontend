import {describe, expect, it} from 'vitest'

import {createProblemFormData} from '@/components/Admin/resources/competition/problems/createProblemFormData'
import {createPublicationFormData} from '@/components/Admin/resources/competition/publication/createPublicationFormData'
import {createSolutionFormData} from '@/components/Admin/resources/competition/solution/createSolutionFormData'

import {FileInputValue} from './appendFileField'

type Build = (fileKey: string, value: FileInputValue) => FormData

const builders: [string, string, Build][] = [
  ['solution', 'solution', (k, v) => createSolutionFormData({id: 1, score: 7, [k]: v} as never)],
  ['solution', 'corrected_solution', (k, v) => createSolutionFormData({id: 1, score: 7, [k]: v} as never)],
  ['problem', 'image', (k, v) => createProblemFormData({id: 1, text: 'zadanie', [k]: v} as never)],
  ['problem', 'solution_pdf', (k, v) => createProblemFormData({id: 1, text: 'zadanie', [k]: v} as never)],
  ['publication', 'file', (k, v) => createPublicationFormData({id: 1, name: 'leták', [k]: v} as never)],
]

describe.each(builders)('%s form data, %s', (_, fileKey, build) => {
  it('should leave the file out when it is untouched, so the backend keeps it', () => {
    const formData = build(fileKey, 'http://localhost:8000/media/existing.pdf')

    expect(formData.has(fileKey)).toBe(false)
  })

  it('should send an empty value when the file was removed', () => {
    expect(build(fileKey, null).get(fileKey)).toBe('')
  })

  it('should send the new file when one was uploaded', () => {
    const file = new File(['%PDF'], 'new.pdf', {type: 'application/pdf'})

    expect(build(fileKey, {rawFile: file}).get(fileKey)).toBeInstanceOf(File)
  })

  it('should leave the file out when the field was never set (create)', () => {
    expect(build(fileKey, undefined).has(fileKey)).toBe(false)
  })

  it('should keep the other fields', () => {
    expect(build(fileKey, null).get('id')).toBe('1')
  })
})
