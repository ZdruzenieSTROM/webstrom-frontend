import {describe, expect, it} from 'vitest'

import {texDelimitersToDollars} from './texDelimiters'

describe(texDelimitersToDollars, () => {
  it(String.raw`should put \[…\] inside a line on its own $$ lines`, () => {
    expect(texDelimitersToDollars(String.raw`a \[x^2\] b`)).toBe('a \n$$\nx^2\n$$\n b')
  })

  it(String.raw`should turn a \[…\] block into a $$ block, also with CRLF line endings`, () => {
    expect(texDelimitersToDollars('\\[\nx\n\\]')).toBe('\n$$\nx\n$$\n')
    expect(texDelimitersToDollars('\\[\r\nx\r\n\\]\r\nb')).toBe('\n$$\nx\n$$\n\r\nb')
  })

  it(String.raw`should turn \(…\) into inline math $…$`, () => {
    expect(texDelimitersToDollars(String.raw`a \(x\) b`)).toBe('a $x$ b')
  })

  it('should leave existing dollar math alone', () => {
    expect(texDelimitersToDollars('$x$ a $$y$$')).toBe('$x$ a $$y$$')
  })

  it('should leave unpaired delimiters as written', () => {
    expect(texDelimitersToDollars(String.raw`koniec \] a \( bez páru`)).toBe(String.raw`koniec \] a \( bez páru`)
  })
})
