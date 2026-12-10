import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { homeLastmod, lastCommitDate, projectLastmod } from '@/lib/lastmod'

const day = /^\d{4}-\d{2}-\d{2}$/

describe('lastmod', () => {
  it('é a data do último commit do texto, não a do build', () => {
    const expected = execFileSync('git', ['log', '-1', '--format=%cs', '--', 'src/content/projects/en/linkeza.md'], { encoding: 'utf8' }).trim()
    expect(projectLastmod('en', 'linkeza')).toBe(expected)
    expect(homeLastmod('es')).toMatch(day)
  })

  it('sem commit no caminho, nenhuma data', () => {
    expect(lastCommitDate('nao-existe.md')).toBeUndefined()
  })
})
