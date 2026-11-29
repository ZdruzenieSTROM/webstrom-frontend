import type {Nodes, Root} from 'mdast'

export const NBSP = '\u00A0'

// whitespace a line may break at is [ \t\r\n]+ (soft line breaks of Markdown too), a run of it becomes one NBSP

// one-letter words k s v z o u a i (both cases) stick to the next word; not inside words, initials, "x-a", "-l/a"
const oneLetterWord = /(?<![\p{L}\p{N}\p{M}_.'’/-])([ksvzouaiKSVZOUAI])[ \t\r\n]+/gu

// number + unit: 12 %, 20 °C, 5 km, 10 s. The ambiguous one-letter units only before the end, punctuation
// or a non-letter, so "Úloha 3 s pomocou" stays breakable after the number. The one-letter-word rule runs first
// and may already have glued "s" to what follows, so the space after the unit can be an NBSP (`\s` covers it)
const numberUnit =
  /(?<=\d)[ \t\r\n]+(?=[%‰°€]|(?:km|cm|mm|ml|min|kg)(?![\p{L}\p{N}])|[mglsh](?=$|[.,;:!?)\]]|\s+[^\p{L}\s]))/gu

// dates: 15. 11., then the year of 15. 11. 2026 (day and month are glued by then)
const dayMonth = /(?<!\p{N})(\d{1,2}\.)[ \t\r\n]+(?=\d{1,2}\.)/gu
const year = /(?<=(?<!\p{N})\d{1,2}\.\p{Zs}\d{1,2}\.)[ \t\r\n]+(?=\d{4}(?!\p{N}))/gu

// abbreviation before a number: § 5, č. 5, s. 12, str. 12, obr. 3, tab. 2
const abbreviationNumber = /(?<![\p{L}\p{N}])(§|[Čč]\.|[Ss]\.|[Ss]tr\.|[Oo]br\.|[Tt]ab\.)[ \t\r\n]+(?=\d)/gu

// digits separated by single spaces, split into thousands groups by `glueThousands`
const digitGroups = /(?<![\p{N}.,])\d[\d ]*\d(?!\p{N})/gu

// 1 000 000: a group of 1-3 digits followed by groups of exactly 3 digits is one number
const glueThousands = (match: string) => {
  const groups = match.split(' ')
  let result = groups[0]
  for (let i = 1; i < groups.length; i++) {
    const startsNumber = groups[i - 1].length > 0 && groups[i - 1].length <= 3
    // the previous group continues a number when it has 3 digits, or begins one when it has 1-3
    result += groups[i].length === 3 && startsNumber ? NBSP : ' '
    result += groups[i]
  }
  return result
}

/**
 * Slovak typography: puts non-breaking spaces where a line must not break - after one-letter words,
 * between a number and its unit, inside dates, after § / č. / str. before a number and between thousands groups.
 * Idempotent.
 */
export const slovakNbsp = (text: string): string =>
  text
    .replaceAll(oneLetterWord, `$1${NBSP}`)
    .replaceAll(numberUnit, NBSP)
    .replaceAll(dayMonth, `$1${NBSP}`)
    .replaceAll(year, NBSP)
    .replaceAll(abbreviationNumber, `$1${NBSP}`)
    .replaceAll(digitGroups, glueThousands)

// only `text` nodes change: math, code and html are other node types without children, link URLs stay as they are
const walk = (node: Nodes) => {
  if (node.type === 'text') {
    node.value = slovakNbsp(node.value)
    return
  }
  if ('children' in node) for (const child of node.children) walk(child)
}

/** Remark plugin applying `slovakNbsp` to the text of a Markdown document. */
export const remarkSlovakNbsp = () => (tree: Root) => {
  walk(tree)
}
