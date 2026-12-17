import { describe, expect, it } from 'vitest'
import { extractTerminalFileLinkReadings } from './terminal-links'

describe('terminal git diff header paths', () => {
  const unprefixed = (lineText: string) =>
    extractTerminalFileLinkReadings(lineText)
      .repoRootGuesses.filter((link) => link.pathText === 'src/app.ts')
      .map(({ startIndex, endIndex }) => [startIndex, endIndex])

  it('guesses the repo-root path without the git prefix only on git diff header lines', () => {
    expect(unprefixed('--- a/src/app.ts')).toEqual([[6, 16]])
    expect(unprefixed('+++ b/src/app.ts')).toEqual([[6, 16]])
    expect(unprefixed('diff --git a/src/app.ts b/src/app.ts')).toEqual([
      [13, 23],
      [26, 36]
    ])
    expect(unprefixed('see a/src/app.ts')).toEqual([])
  })

  it('guesses the repo-root path on git rename and copy header lines', () => {
    expect(unprefixed('rename from src/app.ts')).toEqual([[12, 22]])
    expect(unprefixed('rename to src/app.ts')).toEqual([[10, 20]])
    expect(unprefixed('copy from src/app.ts')).toEqual([[10, 20]])
    expect(unprefixed('copy to src/app.ts')).toEqual([[8, 18]])
  })

  it('guesses the renamed repo-root path from git brace rename notation', () => {
    const renamed = (lineText: string) =>
      extractTerminalFileLinkReadings(lineText).repoRootGuesses.map(
        ({ pathText, startIndex, endIndex }) => [pathText, startIndex, endIndex]
      )

    expect(renamed(' rename src/{old => new}/app.ts (100%)')).toEqual([['src/new/app.ts', 8, 31]])
    expect(renamed(' src/c/{ => button}/Button.tsx | 0')).toEqual([
      ['src/c/button/Button.tsx', 1, 30]
    ])
    expect(renamed(' rename src/{sub => }/app.ts (100%)')).toEqual([['src/app.ts', 8, 28]])
    expect(renamed(' src/my dir/{x y.ts => z w.ts} | 0')).toEqual([['src/my dir/z w.ts', 1, 30]])
  })
})
