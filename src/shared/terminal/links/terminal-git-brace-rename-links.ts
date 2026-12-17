import type { ParsedTerminalFileLink } from './terminal-links'

const SUMMARY_PREFIXES = [' rename ', ' copy ']
const SUMMARY_SIMILARITY = / \(\d+%\)$/

// Why: git prints a stat or summary path field as `prefix{old => new}suffix` when both paths share
// directories (diff.c pprint_rename); the field may contain spaces, so read it by the line's shape.
function readGitPathField(lineText: string): { start: number; field: string } | null {
  const line = lineText.trimEnd()
  const summaryPrefix = SUMMARY_PREFIXES.find((prefix) => line.startsWith(prefix))
  if (summaryPrefix) {
    const similarity = SUMMARY_SIMILARITY.exec(line)
    return similarity
      ? { start: summaryPrefix.length, field: line.slice(summaryPrefix.length, similarity.index) }
      : null
  }
  const bar = line.indexOf(' | ')
  return line.startsWith(' ') && bar > 1 ? { start: 1, field: line.slice(1, bar).trimEnd() } : null
}

/** The renamed path on a git `--stat` or summary line written as `prefix{old => new}suffix`, read from the repo root. */
export function detectGitBraceRenameLinks(lineText: string): ParsedTerminalFileLink[] {
  if (!lineText.includes(' => ')) {
    return []
  }
  const pathField = readGitPathField(lineText)
  if (!pathField) {
    return []
  }
  const { start, field } = pathField
  const open = field.indexOf('{')
  const arrow = field.indexOf(' => ', open)
  const close = field.indexOf('}', arrow)
  if (open === -1 || arrow === -1 || close === -1) {
    return []
  }
  const prefix = field.slice(0, open)
  const suffix = field.slice(close + 1)
  // Why: git splits only at directory boundaries; a shortened stat path (`.../{a => b}/x`) is incomplete.
  if (
    (prefix !== '' && !prefix.endsWith('/')) ||
    (suffix !== '' && !suffix.startsWith('/')) ||
    prefix.startsWith('...')
  ) {
    return []
  }
  // Why: an empty side (`src/{sub => }/a.ts`) leaves a doubled or leading separator.
  const pathText = `${prefix}${field.slice(arrow + 4, close)}${suffix}`
    .replace(/\/{2,}/g, '/')
    .replace(/^\//, '')
  if (pathText === '' || pathText.endsWith('/')) {
    return []
  }
  return [
    {
      pathText,
      line: null,
      column: null,
      startIndex: start,
      endIndex: start + field.length,
      displayText: field
    }
  ]
}
