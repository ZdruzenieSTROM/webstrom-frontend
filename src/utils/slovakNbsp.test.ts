import type {Root} from 'mdast'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkParse from 'remark-parse'
import {unified} from 'unified'
import {describe, expect, it} from 'vitest'

import {NBSP, remarkSlovakNbsp, slovakNbsp} from './slovakNbsp'

// readable expectations: `~` stands for a non-breaking space
const n = (text: string) => text.replaceAll('~', NBSP)

describe(slovakNbsp, () => {
  it.each([
    ['v dome', 'v~dome'],
    ['A potom', 'A~potom'],
    ['K moru', 'K~moru'],
    ['(v zátvorke)', '(v~zátvorke)'],
    ['„a tak', '„a~tak'],
    ['a v dome', 'a~v~dome'],
    ['v\ndome', 'v~dome'],
    ['v  dome', 'v~dome'],
    ['dom a ', 'dom a~'],
    ['ža v dome', 'ža v~dome'],
    ['Idem k nej a s ním', 'Idem k~nej a~s~ním'],
  ])('should glue the one-letter word in %j', (input, expected) => {
    expect(slovakNbsp(input)).toBe(n(expected))
  })

  it.each(['dom', 'Ivan a', 'J. V. Novák', 'pes s.', 'x-a b', 'nepoužil/a umelú', 'žav dome'])(
    'should leave %j unchanged',
    (input) => {
      expect(slovakNbsp(input)).toBe(input)
    },
  )

  it.each([
    ['12 %', '12~%'],
    ['3 ‰', '3~‰'],
    ['20 °C', '20~°C'],
    ['90 °', '90~°'],
    ['5 €', '5~€'],
    ['5 km', '5~km'],
    ['2,5 kg', '2,5~kg'],
    ['10 s', '10~s'],
    ['trvá 10 s.', 'trvá 10~s.'],
    ['3 h)', '3~h)'],
    ['5 min', '5~min'],
    ['Úloha 3 s pomocou', 'Úloha 3 s~pomocou'],
    ['10 s 5', '10~s~5'],
    ['trvá 10 s (asi)', 'trvá 10~s~(asi)'],
  ])('should glue the number and unit in %j', (input, expected) => {
    expect(slovakNbsp(input)).toBe(n(expected))
  })

  it.each(['5 bodov', '5 minút', '5 hodín', '5 mincí'])('should not glue a word after a number in %j', (input) => {
    expect(slovakNbsp(input)).toBe(input)
  })

  it.each([
    ['15. 11.', '15.~11.'],
    ['15. 11. 2026', '15.~11.~2026'],
    ['15.11.', '15.11.'],
  ])('should keep the date %j together', (input, expected) => {
    expect(slovakNbsp(input)).toBe(n(expected))
  })

  it.each([
    ['§ 5', '§~5'],
    ['č. 5', 'č.~5'],
    ['s. 12', 's.~12'],
    ['str. 12', 'str.~12'],
    ['obr. 3', 'obr.~3'],
    ['Tab. 2', 'Tab.~2'],
    ['s. r. o.', 's. r. o.'],
  ])('should glue the abbreviation and number in %j', (input, expected) => {
    expect(slovakNbsp(input)).toBe(n(expected))
  })

  it.each([
    ['1 000 000', '1~000~000'],
    ['12 345', '12~345'],
    ['1 23', '1 23'],
    ['1234 567', '1234 567'],
  ])('should handle thousands groups in %j', (input, expected) => {
    expect(slovakNbsp(input)).toBe(n(expected))
  })

  it('should be idempotent', () => {
    const text = 'Ideme v sobotu 15. 11. 2026 o 10 h a prejdeme 1 000 km, viď obr. 3 a § 5.'
    const once = slovakNbsp(text)

    expect(once).not.toBe(text)
    expect(slovakNbsp(once)).toBe(once)
  })
})

const processor = unified().use(remarkParse).use(remarkGfm).use(remarkMath).use(remarkSlovakNbsp)

const transform = (markdown: string): Root => processor.runSync(processor.parse(markdown)) as Root

// JSON of the tree without positions, so the values of all nodes can be searched
const dump = (markdown: string) =>
  JSON.stringify(transform(markdown), (key, value) => (key === 'position' ? undefined : value))

describe(remarkSlovakNbsp, () => {
  it('should glue text before inline math and leave the math alone', () => {
    const tree = dump(String.raw`Ideme v $x$ a $\text{v dome}$`)

    expect(tree).toContain(n('Ideme v~'))
    expect(tree).toContain(String.raw`"value":"\\text{v dome}"`)
  })

  it('should leave block math alone', () => {
    expect(dump('$$\na b\n$$')).toContain('"value":"a b"')
  })

  it('should leave inline and fenced code alone', () => {
    const tree = dump('Kód `a b` a\n\n```\nv dome\n```')

    expect(tree).toContain('"value":"a b"')
    expect(tree).toContain(String.raw`"value":"v dome"`)
  })

  it('should glue link text but keep the URL', () => {
    const tree = dump('[v dome](https://a.sk/v%20x)')

    expect(tree).toContain(n('"value":"v~dome"'))
    expect(tree).toContain('"url":"https://a.sk/v%20x"')
  })

  it('should not join a one-letter word inside emphasis with the next text node', () => {
    const tree = dump('a *v* dome')

    expect(tree).toContain(n('"value":"a~"'))
    expect(tree).toContain('"value":"v"')
    expect(tree).toContain('"value":" dome"')
  })
})
