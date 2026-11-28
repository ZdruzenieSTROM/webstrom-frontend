import {describe, expect, it} from 'vitest'

import {renderWithProviders} from '@/utils/testUtils'

import {PostMarkdown} from './PostMarkdown'

describe(PostMarkdown, () => {
  it(String.raw`should render \[…\] on its own lines as display math`, () => {
    const content = String.raw`Platí
\[
a^2 + b^2 = c^2
\]
pre \(c > 0\).`
    const {container} = renderWithProviders(<PostMarkdown content={content} />)

    expect(container.querySelectorAll('.katex-display')).toHaveLength(1)
    expect(container.querySelectorAll('.katex')).toHaveLength(2)
  })
})
