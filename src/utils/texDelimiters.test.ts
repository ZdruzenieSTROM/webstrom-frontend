import {describe, expect, it} from 'vitest'

import {texDelimitersToDollars} from './texDelimiters'

describe(texDelimitersToDollars, () => {
  it(String.raw`should turn \[…\] into display math $$…$$`, () => {
    expect(texDelimitersToDollars(String.raw`a \[x^2\] b`)).toBe('a $$x^2$$ b')
  })

  it(String.raw`should turn \(…\) into inline math $…$`, () => {
    expect(texDelimitersToDollars(String.raw`a \(x\) b`)).toBe('a $x$ b')
  })

  it('should convert both kinds in one text, across lines', () => {
    expect(
      texDelimitersToDollars(String.raw`Nech \(n > 1\). Potom
\[
\sum_{i=1}^n i = \frac{n(n+1)}{2}
\]
pre \(n\).`),
    ).toBe(String.raw`Nech $n > 1$. Potom
$$
\sum_{i=1}^n i = \frac{n(n+1)}{2}
$$
pre $n$.`)
  })

  it('should leave existing dollar math alone', () => {
    expect(texDelimitersToDollars('$x$ a $$y$$')).toBe('$x$ a $$y$$')
  })

  it('should leave unpaired delimiters as written', () => {
    expect(texDelimitersToDollars(String.raw`koniec \] a \( bez páru`)).toBe(String.raw`koniec \] a \( bez páru`)
  })
})
