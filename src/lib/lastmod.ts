import { execFileSync } from 'node:child_process'
import type { Locale } from '@/i18n/locales'

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

/**
 * Data (AAAA-MM-DD) do último commit que mexeu em algum destes caminhos. Sem o histórico completo
 * (clone raso, sem git) devolve undefined, em vez da data do build; o check-dist acusa a falta.
 */
export function lastCommitDate(...paths: string[]): string | undefined {
  try {
    if (git('rev-parse', '--is-shallow-repository') !== 'false') return undefined
    return git('log', '-1', '--format=%cs', '--', ...paths) || undefined
  } catch {
    return undefined
  }
}

/** O texto da home: mensagens do idioma, dados (experiência, competências, projetos) e os resumos dos projetos. */
export const homeSources = (l: Locale) => [`messages/${l}.json`, 'src/data', `src/content/projects/${l}`]
export const homeLastmod = (l: Locale) => lastCommitDate(...homeSources(l))
/** O texto de um projeto é o corpo do seu Markdown no idioma. */
export const projectLastmod = (l: Locale, slug: string) => lastCommitDate(`src/content/projects/${l}/${slug}.md`)
