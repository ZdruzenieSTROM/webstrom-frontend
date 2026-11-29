import {describe, expect, it} from 'vitest'

import {NBSP} from '@/utils/slovakNbsp'
import {renderWithProviders} from '@/utils/testUtils'

import {katexMacros} from './katexMacros'
import {Markdown} from './Markdown'

describe(Markdown, () => {
  it('should render the siunitx macros the seminars use', () => {
    const {container} = renderWithProviders(<Markdown content={String.raw`Obsah je $\SI{6}{\metre\squared}$.`} />)

    expect(container.querySelector('.katex-error')).toBeNull()
    expect(container.querySelector('.katex-html')?.textContent).toBe('6m2')
  })

  it(String.raw`should render $$…$$ and \[…\] as display math wherever they stand`, () => {
    const {container} = renderWithProviders(
      <Markdown content={'Dokážte, že $$a \\geq b$$ pre $a > 0$.\r\n$$c^2$$\r\na \\[d^2\\] koniec.'} />,
    )

    expect(container.querySelectorAll('.katex-display')).toHaveLength(3)
    expect(container.querySelectorAll('.katex')).toHaveLength(4)
    expect(container.querySelector('.katex-error')).toBeNull()
  })

  it(String.raw`should not let a \gdef in one text change the shared macros`, () => {
    renderWithProviders(<Markdown content={String.raw`$\gdef\foo{X}\foo$`} />)

    expect(Object.keys(katexMacros)).not.toContain(String.raw`\foo`)
  })

  it('should put non-breaking spaces into the text but not into math or link URLs', () => {
    const {container} = renderWithProviders(<Markdown content="Ideme v $x$ a [v dome](https://a.sk/v-dome)" />)

    // raw textContent: getByText would normalise the NBSPs to spaces
    expect(container.textContent).toContain(`Ideme v${NBSP}`)
    expect(container.textContent).toContain(`a${NBSP}v${NBSP}dome`)
    expect(container.querySelector('.katex-error')).toBeNull()
    expect(container.querySelector('a')?.getAttribute('href')).toBe('https://a.sk/v-dome')
  })
})
