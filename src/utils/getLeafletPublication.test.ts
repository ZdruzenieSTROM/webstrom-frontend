import {describe, expect, it} from 'vitest'

import {Publication, PublicationTypes} from '@/types/api/competition'

import {getLeafletPublication, MAGAZINE_ORDER} from './getLeafletPublication'

const makePublication = (overrides: Partial<Publication>): Publication => ({
  id: 1,
  name: null,
  file: '/media/publications/file.pdf',
  publication_type: PublicationTypes.LEAFLET.id,
  event: 1,
  order: 1,
  ...overrides,
})

describe('getLeafletPublication', () => {
  it('finds the LEAFLET publication with the given order', () => {
    const magazine = makePublication({id: 2, order: MAGAZINE_ORDER})
    const solutions = makePublication({id: 3, order: 2})

    expect(getLeafletPublication([solutions, magazine], MAGAZINE_ORDER)).toBe(magazine)
    expect(getLeafletPublication([solutions, magazine], 2)).toBe(solutions)
  })

  it('ignores other publication types with the same order', () => {
    const publications = [
      makePublication({id: 2, publication_type: PublicationTypes.SOLUTIONS.id}),
      makePublication({id: 3, publication_type: null}),
    ]

    expect(getLeafletPublication(publications, MAGAZINE_ORDER)).toBeUndefined()
  })

  it('ignores LEAFLET publications with another order', () => {
    expect(getLeafletPublication([makePublication({order: 3})], MAGAZINE_ORDER)).toBeUndefined()
  })

  it('returns undefined for missing or empty publications', () => {
    expect(getLeafletPublication(undefined, MAGAZINE_ORDER)).toBeUndefined()
    expect(getLeafletPublication([], MAGAZINE_ORDER)).toBeUndefined()
  })
})
