import {describe, expect, it} from 'vitest'

import {getSeasonLabel, getSeasonSlug, getSemesterProblemsUrl, getSemesterResultsUrl} from './semesterUrls'

describe('semesterUrls', () => {
  it('maps season codes to slugs and labels', () => {
    expect(getSeasonSlug(0)).toBe('zima')
    expect(getSeasonSlug(1)).toBe('leto')
    expect(getSeasonLabel(0)).toBe('zimný semester')
    expect(getSeasonLabel(1)).toBe('letný semester')
  })

  it('builds absolute problems URLs in the given seminar', () => {
    expect(getSemesterProblemsUrl('strom', {year: 49, season_code: 0})).toBe('/strom/zadania/49/zima')
    expect(getSemesterProblemsUrl('matik', {year: 40, season_code: 1})).toBe('/matik/zadania/40/leto')
  })

  it('builds absolute results URLs in the given seminar', () => {
    expect(getSemesterResultsUrl('strom', {year: 49, season_code: 1})).toBe('/strom/poradie/49/leto')
    expect(getSemesterResultsUrl('malynar', {year: 12, season_code: 0})).toBe('/malynar/poradie/12/zima')
  })
})
