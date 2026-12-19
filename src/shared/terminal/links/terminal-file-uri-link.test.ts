import { describe, expect, it } from 'vitest'
import { extractTerminalFileLinks } from './terminal-links'

describe('plain-text file URIs', () => {
  it('reads the single-slash URI Java prints as its absolute path', () => {
    expect(extractTerminalFileLinks('file:/home/u/a.html:3')[0]).toEqual({
      pathText: '/home/u/a.html',
      line: 3,
      column: null,
      startIndex: 0,
      endIndex: 21,
      displayText: 'file:/home/u/a.html:3'
    })
  })

  it.each(['。', '，然後重試。'])('keeps a file URI location before %s', (suffix) => {
    expect(extractTerminalFileLinks(`請查看 file:///tmp/app.ts:12:3${suffix}`)[0]).toEqual({
      pathText: '/tmp/app.ts',
      line: 12,
      column: 3,
      startIndex: 4,
      endIndex: 27,
      displayText: 'file:///tmp/app.ts:12:3'
    })
  })

  it.each(['The file:// protocol is blocked', 'see file:/. here'])(
    'does not read a scheme-only file URI as the root in %s',
    (lineText) => {
      const links = extractTerminalFileLinks(lineText)
      expect(links.some((link) => link.displayText.includes('file:'))).toBe(false)
    }
  )
})
