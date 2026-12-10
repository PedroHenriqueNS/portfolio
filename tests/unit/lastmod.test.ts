import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { homeLastmod, lastVisibleChange, projectEntry, projectLastmod, visible } from '@/lib/lastmod'

const day = /^\d{4}-\d{2}-\d{2}$/
const md = (seoTitle: string, summary: string, body: string) =>
  `---\nsummary: ${summary}\n${seoTitle ? `seoTitle: ${seoTitle}\n` : ''}---\n\n${body}\n`
const entry = (slug: string, stack: string) => `  { slug: '${slug}', title: 'X', stack: [${stack}] },`

/** Um repositório de mentira, com um commit por dia, para provar a regra sem depender do histórico real. */
const repo = mkdtempSync(join(tmpdir(), 'lastmod-'))
const run = (...args: string[]) => execFileSync('git', args, { cwd: repo, stdio: 'ignore' })
run('init', '-q', '-b', 'main')
run('config', 'user.email', 'test@example.com')
run('config', 'user.name', 'test')
function commit(date: string, files: Record<string, string>) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(repo, path)), { recursive: true })
    writeFileSync(join(repo, path), text)
  }
  run('add', '-A')
  execFileSync('git', ['commit', '-q', '-m', date], { cwd: repo, env: { ...process.env, GIT_AUTHOR_DATE: `${date}T12:00:00Z`, GIT_COMMITTER_DATE: `${date}T12:00:00Z` } })
}
afterAll(() => rmSync(repo, { recursive: true, force: true }))

const MD = 'src/content/projects/pt-br/a.md'
const DATA = 'src/data/projects.ts'
const page = () =>
  lastVisibleChange([MD, DATA], (path, text) => (path === DATA ? projectEntry('a', text) : visible(path, text)), repo)

describe('lastVisibleChange', () => {
  it('só muda quando o texto visível da página muda', () => {
    commit('2026-01-01', { [MD]: md('', 'Resumo.', 'Descrição.'), [DATA]: `${entry('a', "'react'")}\n${entry('b', "'vue'")}\n` })
    expect(page()).toBe('2026-01-01')

    // O <title> (seoTitle) entrou e depois mudou: a data fica.
    commit('2026-01-15', { [MD]: md('A: um site', 'Resumo.', 'Descrição.') })
    expect(page()).toBe('2026-01-01')
    commit('2026-02-01', { [MD]: md('A: um site em React', 'Resumo.', 'Descrição.') })
    expect(page()).toBe('2026-01-01')

    // Outro projeto mudou no mesmo arquivo de dados: a data fica.
    commit('2026-03-01', { [DATA]: `${entry('a', "'react'")}\n${entry('b', "'svelte'")}\n` })
    expect(page()).toBe('2026-01-01')

    // A stack deste projeto mudou: a data anda, sem mexer no .md.
    commit('2026-04-01', { [DATA]: `${entry('a', "'react', 'vite'")}\n${entry('b', "'svelte'")}\n` })
    expect(page()).toBe('2026-04-01')

    // O resumo aparece na página: a data anda.
    commit('2026-05-01', { [MD]: md('A: um site em React', 'Outro resumo.', 'Descrição.') })
    expect(page()).toBe('2026-05-01')

    // A descrição (corpo) mudou e voltou: vale a data em que o texto de hoje passou a valer.
    commit('2026-06-01', { [MD]: md('A: um site em React', 'Outro resumo.', 'Descrição nova.') })
    commit('2026-07-01', { [MD]: md('A: um site em React', 'Outro resumo.', 'Descrição.') })
    expect(page()).toBe('2026-07-01')
  })

  it('nas mensagens, as chaves seo_* não contam', () => {
    const before = JSON.stringify({ about: 'Oi', seo_home_title: 'T' })
    expect(visible('messages/pt-br.json', before)).toBe(visible('messages/pt-br.json', JSON.stringify({ about: 'Oi', seo_home_title: 'Outro' })))
    expect(visible('messages/pt-br.json', before)).not.toBe(visible('messages/pt-br.json', JSON.stringify({ about: 'Olá', seo_home_title: 'T' })))
  })

  it('sem commit no caminho, nenhuma data', () => {
    expect(lastVisibleChange(['nao-existe.md'], visible, repo)).toBeUndefined()
  })
})

describe('lastmod do site', () => {
  it('cada página tem uma data do git', () => {
    expect(projectLastmod('en', 'linkeza')).toMatch(day)
    expect(homeLastmod('es')).toMatch(day)
  })
})
