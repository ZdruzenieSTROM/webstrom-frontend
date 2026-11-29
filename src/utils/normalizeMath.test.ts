import {describe, expect, it} from 'vitest'

import {normalizeMath} from './normalizeMath'

describe(normalizeMath, () => {
  it(String.raw`should put \[…\] inside a line on its own $$ lines`, () => {
    expect(normalizeMath(String.raw`a \[x^2\] b`)).toBe('a \n$$\nx^2\n$$\n b')
  })

  it('should put $$…$$ inside a line or alone on a line on its own $$ lines', () => {
    expect(normalizeMath('a $$x^2$$ b')).toBe('a \n$$\nx^2\n$$\n b')
    expect(normalizeMath('a\r\n$$x^2$$\r\nb')).toBe('a\r\n\n$$\nx^2\n$$\n\r\nb')
  })

  it('should keep display blocks as display blocks, also with CRLF line endings', () => {
    expect(normalizeMath('\\[\nx\n\\]')).toBe('\n$$\nx\n$$\n')
    expect(normalizeMath('\\[\r\nx\r\n\\]\r\nb')).toBe('\n$$\nx\n$$\n\r\nb')
    expect(normalizeMath('$$\nx\n$$')).toBe('\n$$\nx\n$$\n')
  })

  it('should move punctuation right after a display formula inside it', () => {
    expect(normalizeMath('platí $$x = y$$. Ďalej')).toBe('platí \n$$\nx = y.\n$$\n Ďalej')
  })

  it(String.raw`should turn \(…\) into inline math $…$ and leave $…$ alone`, () => {
    expect(normalizeMath(String.raw`a \(x\) b $y$`)).toBe('a $x$ b $y$')
  })

  it('should leave unpaired delimiters as written', () => {
    expect(normalizeMath(String.raw`koniec \] a \( bez páru`)).toBe(String.raw`koniec \] a \( bez páru`)
  })
})
