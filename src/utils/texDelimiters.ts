// remark-math understands only $…$ and $$…$$, and $$…$$ is display math only when each $$ stands on its own line
// (`a $$x$$ b` and even a line holding just `$$x$$` render inline). The seminars write \(…\) and \[…\] as in LaTeX,
// where \[…\] is always display math, so it is put on its own lines wherever it stands.
// Function replacers on purpose: in a replacement string `$$` means one literal `$`.
// Only paired delimiters are replaced, so a lone `\]` in ordinary text stays as written.
// SHORTCUT: \[…\] inside a list item or blockquote ends that list/quote, because the new lines carry no indentation or
// `>`; nothing on prod does that, carry the line's prefix over if a text ever needs it.
export const texDelimitersToDollars = (value: string) =>
  value
    .replaceAll(/\\\((.+?)\\\)/gs, (_, expr) => `$${expr}$`)
    .replaceAll(/\\\[(.+?)\\]/gs, (_, expr: string) => `\n$$\n${expr.trim()}\n$$\n`)
