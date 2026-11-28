// remark-math understands only $…$ and $$…$$ (display math only when the $$ stand on their own lines), the seminars
// write \(…\) and \[…\] too.
// Function replacers on purpose: in a replacement string `$$` means one literal `$`, so `'$$'` would turn \[x\] into $x$.
// Only paired delimiters are replaced, so a lone `\]` in ordinary text stays as written.
export const texDelimitersToDollars = (value: string) =>
  value.replaceAll(/\\\((.+?)\\\)/gs, (_, expr) => `$${expr}$`).replaceAll(/\\\[(.+?)\\]/gs, (_, expr) => `$$${expr}$$`)
