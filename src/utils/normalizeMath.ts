// remark-math understands only $…$ and $$…$$, and $$…$$ is display math only when each $$ stands on its own line
// (`a $$x$$ b` and even a line holding just `$$x$$` render inline). Authors write \(…\), \[…\] and $$…$$ as in LaTeX,
// where \[…\] and $$…$$ are always display math, so both are put on their own lines wherever they stand.
// Punctuation right after a display formula moves inside it, otherwise it would be left alone on the next line.
// Function replacers on purpose: in a replacement string `$$` means one literal `$`.
// Only paired delimiters are replaced, so a lone `\]` in ordinary text stays as written.
// SHORTCUT: plain text replacement, blind to Markdown structure. A display formula inside a list item or blockquote
// ends that list/quote (the new lines carry no indentation or `>`), and delimiters inside code spans and fenced code
// blocks are rewritten too, so a text showing how to write math would render a formula instead. Nothing on prod does
// either; skip code and carry the line's prefix over once a text needs it.
export const normalizeMath = (value: string) =>
  value
    .replaceAll(
      /(?:\\\[(.+?)\\]|\$\$(.+?)\$\$)([.,;:]?)/gs,
      (_, tex: string | undefined, dollars: string | undefined, punctuation: string) =>
        `\n$$\n${(tex ?? dollars ?? '').trim()}${punctuation}\n$$\n`,
    )
    .replaceAll(/\\\((.+?)\\\)/gs, (_, expr) => `$${expr}$`)
