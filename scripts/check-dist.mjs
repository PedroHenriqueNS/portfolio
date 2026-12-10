import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { KEY } from './indexnow.mjs'

const SITE = 'https://pedrohenriquens.com.br'
const LANG = { 'pt-br': 'pt-BR', en: 'en-US', es: 'es' }
const HREFLANG = ['pt-BR', 'en', 'es', 'x-default']
const PAGES = 57
const SITEMAP_URLS = 54

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))

/** dist/en/projects/x.html -> /en/projects/x; index.html -> / */
const pathOf = (file) => ('/' + file.replace(/\.html$/, '')).replace(/\/index$/, '') || '/'
const localeOf = (path) => (['en', 'es'].includes(path.split('/')[1]) ? path.split('/')[1] : 'pt-br')
const attr = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1]
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'")

/**
 * O llms.txt diz o mesmo que a home em português: as competências da seção Skills, na mesma ordem, o
 * "Como trabalho" e o que o Pedro procura.
 */
export function checkLlms(llms, home, messages) {
  const errors = []
  const page = [...home.matchAll(/class="sk-text"[^>]*>([^<]*)</g)].map((m) => decode(m[1]))
  const section = llms.split('\n## Competências\n')[1]?.split('\n## ')[0] ?? ''
  const listed = [...section.matchAll(/^- [^:]+: (.+)$/gm)].flatMap((m) => m[1].split(', '))
  if (!page.length) errors.push('index.html: nenhuma competência (.sk-text)')
  if (listed.join('|') !== page.join('|')) errors.push(`llms.txt: as competências diferem da home (${listed.length} no llms.txt, ${page.length} na home)`)
  for (const key of ['skills_how', 'contact_open']) {
    if (!decode(home).includes(messages[key])) errors.push(`index.html: falta "${messages[key]}"`)
    if (!llms.includes(messages[key])) errors.push(`llms.txt: falta "${messages[key]}"`)
  }
  return errors
}

/** Confere o dist/ construído; devolve a lista de problemas e o número de páginas. */
export function checkDist(dist, messages) {
  const errors = []
  const files = walk(dist).map((f) => relative(dist, f).split('\\').join('/'))
  const pages = files.filter((f) => f.endsWith('.html'))
  if (pages.length !== PAGES) errors.push(`esperava ${PAGES} páginas .html, achei ${pages.length}`)

  const hreflangs = new Map()
  for (const file of pages) {
    const html = readFileSync(join(dist, file), 'utf8')
    const path = pathOf(file)
    const locale = localeOf(path)
    const lang = html.match(/<html[^>]*\blang="([^"]*)"/)?.[1]
    if (lang !== LANG[locale]) errors.push(`${file}: lang="${lang}", esperava "${LANG[locale]}"`)

    const canonical = [...html.matchAll(/<link[^>]*rel="canonical"[^>]*>/g)].map((t) => attr(t[0], 'href'))
    const altTags = [...html.matchAll(/<link[^>]*rel="alternate"[^>]*hreflang[^>]*>/g)]
    const notFound = path.endsWith('/404')
    const noindex = /<meta name="robots" content="noindex"/.test(html)
    if (noindex !== notFound) errors.push(`${file}: noindex ${noindex ? 'numa página indexável' : 'ausente na 404'}`)
    if (notFound) {
      // /404, /en/404 e /es/404 respondem 404: a página não aponta para nenhum endereço canônico.
      if (canonical.length || altTags.length) errors.push(`${file}: a 404 não deve ter canonical nem hreflang`)
    } else {
      if (canonical.length !== 1 || canonical[0] !== SITE + path) errors.push(`${file}: canonical ${canonical.join(', ') || 'ausente'}, esperava ${SITE + path}`)
      const alts = Object.fromEntries(altTags.map((t) => [attr(t[0], 'hreflang'), attr(t[0], 'href')]))
      for (const h of HREFLANG) if (!alts[h]) errors.push(`${file}: falta hreflang="${h}"`)
      hreflangs.set(SITE + path, { file, alts })
    }

    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    if (!ld.length) errors.push(`${file}: sem JSON-LD`)
    for (const [, json] of ld) {
      try {
        JSON.parse(json)
      } catch (e) {
        errors.push(`${file}: JSON-LD inválido (${e.message})`)
      }
    }

    const skip = messages[locale].header_skip
    if (['/', '/en', '/es'].includes(path) && !decode(html).includes(messages[locale].contact_open)) errors.push(`${file}: falta "${messages[locale].contact_open}"`)
    if (!decode(html).includes(skip)) errors.push(`${file}: não contém "${skip}" (texto de ${locale})`)
  }

  // Recíproco: cada alternativa aponta de volta para esta página com o hreflang desta página.
  for (const [url, { file, alts }] of hreflangs) {
    const own = { 'pt-br': 'pt-BR', en: 'en', es: 'es' }[localeOf(url.slice(SITE.length) || '/')]
    if (alts[own] !== url) errors.push(`${file}: hreflang="${own}" deveria apontar para a própria página`)
    if (alts['x-default'] !== alts['pt-BR']) errors.push(`${file}: x-default aponta para ${alts['x-default']}, esperava ${alts['pt-BR']}`)
    for (const h of ['pt-BR', 'en', 'es']) {
      const other = hreflangs.get(alts[h])
      if (!other) errors.push(`${file}: hreflang="${h}" aponta para ${alts[h]}, que não existe`)
      else if (other.alts[own] !== url) errors.push(`${file}: ${alts[h]} não devolve hreflang="${own}" para ${url}`)
    }
  }

  const sitemap = existsSync(join(dist, 'sitemap.xml')) ? readFileSync(join(dist, 'sitemap.xml'), 'utf8') : ''
  const locs = sitemap.match(/<loc>/g)?.length ?? 0
  if (locs !== SITEMAP_URLS) errors.push(`sitemap.xml: ${locs} <loc>, esperava ${SITEMAP_URLS}`)
  const xDefault = sitemap.match(/hreflang="x-default"/g)?.length ?? 0
  if (xDefault !== SITEMAP_URLS) errors.push(`sitemap.xml: ${xDefault} x-default, esperava ${SITEMAP_URLS}`)
  // A data vem do git (src/lib/lastmod.ts); num clone raso ela some, e o build tem de falhar.
  const lastmods = sitemap.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)?.length ?? 0
  if (lastmods !== SITEMAP_URLS) errors.push(`sitemap.xml: ${lastmods} <lastmod> com data, esperava ${SITEMAP_URLS} (o build precisa do histórico do git: fetch-depth: 0)`)
  const llms = existsSync(join(dist, 'llms.txt')) ? readFileSync(join(dist, 'llms.txt'), 'utf8') : null
  if (llms === null) errors.push('falta llms.txt')
  else if (!/^Atualizado em \d{4}-\d{2}-\d{2}\. /m.test(llms)) errors.push('llms.txt: falta "Atualizado em AAAA-MM-DD"')
  if (llms !== null) errors.push(...checkLlms(llms, readFileSync(join(dist, 'index.html'), 'utf8'), messages['pt-br']))
  // A chave do IndexNow, lida pelos buscadores em https://<host>/<chave>.txt (scripts/indexnow.mjs).
  const keyFile = join(dist, `${KEY}.txt`)
  if (!existsSync(keyFile) || readFileSync(keyFile, 'utf8').trim() !== KEY) errors.push(`falta ${KEY}.txt com a chave do IndexNow`)

  for (const file of files.filter((f) => f.endsWith('.js'))) {
    if (readFileSync(join(dist, file), 'utf8').includes('paraglide')) errors.push(`${file}: contém "paraglide" (mensagem importada em script do navegador)`)
  }
  return { errors, pages: pages.length }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL('..', import.meta.url)
  const read = (l) => JSON.parse(readFileSync(new URL(`messages/${l}.json`, root), 'utf8'))
  const { errors, pages } = checkDist(fileURLToPath(new URL('dist', root)), { 'pt-br': read('pt-br'), en: read('en'), es: read('es') })
  if (errors.length) {
    console.error(`check-dist: ${errors.length} problema(s)\n` + errors.join('\n'))
    process.exit(1)
  }
  console.log(`check-dist ok: ${pages} páginas, sitemap com ${SITEMAP_URLS} URLs, llms.txt presente`)
}
