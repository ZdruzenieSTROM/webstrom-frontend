import {describe, expect, it} from 'vitest'

import {renderWithProviders} from '@/utils/testUtils'

import {PostMarkdown} from './PostMarkdown'

const render = (content: string) => renderWithProviders(<PostMarkdown content={content} />).container

describe(PostMarkdown, () => {
  it(String.raw`should render \[…\] as display math wherever it stands`, () => {
    expect(
      render(String.raw`Platí \[a^2 + b^2 = c^2\] pre \(c > 0\).`).querySelectorAll('.katex-display'),
    ).toHaveLength(1)
    expect(
      render(String.raw`Platí
\[a^2 + b^2 = c^2\]
pre c.`).querySelectorAll('.katex-display'),
    ).toHaveLength(1)
    expect(render('Platí\r\n\\[\r\na^2 + b^2 = c^2\r\n\\]\r\npre c.').querySelectorAll('.katex-display')).toHaveLength(
      1,
    )
  })

  it(String.raw`should keep the text around a \[…\] and render \(…\) inline`, () => {
    const container = render(String.raw`Platí \[a^2 + b^2 = c^2\] pre \(c > 0\).`)

    expect(container.querySelectorAll('.katex')).toHaveLength(2)
    expect(container.textContent).toMatch(/^Platí.*pre .*\.$/s)
  })
})
