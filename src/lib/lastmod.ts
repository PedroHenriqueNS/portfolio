import { execFileSync } from 'node:child_process'
import type { Locale } from '@/i18n/locales'

/** O que a página mostra de um arquivo, numa versão dele. */
export type Pick = (path: string, text: string) => string

/**
 * O texto visível de cada arquivo: o `.md` sem o `seoTitle` (vai só para o <title>) e as mensagens sem as
 * `seo_*` (título, descrição e textos do JSON-LD). Mudar só metadados não é atualizar a página.
 */
export const visible: Pick = (path, text) => {
  if (path.endsWith('.md')) return text.replace(/^seoTitle:.*\r?\n?/m, '')
  if (path.startsWith('messages/') && path.endsWith('.json')) {
    try {
      return JSON.stringify(Object.entries(JSON.parse(text)).filter(([key]) => !key.startsWith('seo_')))
    } catch {
      return text
    }
  }
  return text
}

/**
 * Data (AAAA-MM-DD) da última mudança visível nestes caminhos: o commit mais antigo da sequência, a partir do
 * último, em que o texto visível (`pick`) ainda é o de hoje. Um commit que só mexe em metadados não conta.
 * Sem o histórico completo (clone raso, sem git) devolve undefined, em vez da data do build; o check-dist
 * acusa a falta.
 */
export function lastVisibleChange(paths: string[], pick: Pick = visible, cwd?: string): string | undefined {
  const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 })
  try {
    if (git('rev-parse', '--is-shallow-repository').trim() !== 'false') return undefined
    const commits = git('log', '--format=%H %cs', '--', ...paths).trim().split('\n').filter(Boolean).map((l) => l.split(' '))
    const blobs = new Map<string, string>()
    const state = (rev: string) =>
      git('ls-tree', '-r', rev, '--', ...paths)
        .split('\n')
        .filter(Boolean)
        .map((line) => {
          const [meta, path] = line.split('\t')
          const blob = meta.split(' ')[2]
          if (!blobs.has(blob)) blobs.set(blob, git('cat-file', 'blob', blob))
          return `${path}\n${pick(path, blobs.get(blob)!)}`
        })
        .join('\0')
    let date: string | undefined
    const now = commits[0] && state(commits[0][0])
    for (const [rev, day] of commits) {
      if (state(rev) !== now) break
      date = day
    }
    return date
  } catch {
    return undefined
  }
}

const cache = new Map<string, string | undefined>()
const memo = (key: string, get: () => string | undefined) => {
  if (!cache.has(key)) cache.set(key, get())
  return cache.get(key)
}

/** O texto da home: mensagens do idioma, dados (experiência, competências, projetos) e os resumos dos projetos. */
export const homeSources = (l: Locale) => [`messages/${l}.json`, 'src/data', `src/content/projects/${l}`]
export const homeLastmod = (l: Locale) => memo(`home:${l}`, () => lastVisibleChange(homeSources(l)))

/** A linha do projeto em `src/data/projects.ts`: nome, tipo, data, stack, links e imagem. */
export const projectEntry = (slug: string, text: string) => text.split('\n').find((line) => line.includes(`slug: '${slug}'`)) ?? ''

/** O texto de um projeto: o seu Markdown no idioma (resumo e descrição) e a sua linha em `src/data/projects.ts`. */
export const projectLastmod = (l: Locale, slug: string) =>
  memo(`project:${l}:${slug}`, () =>
    lastVisibleChange([`src/content/projects/${l}/${slug}.md`, 'src/data/projects.ts'], (path, text) =>
      path === 'src/data/projects.ts' ? projectEntry(slug, text) : visible(path, text),
    ),
  )
