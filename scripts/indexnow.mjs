// Roda no deploy, depois do rsync (deploy.yml): avisa o IndexNow das URLs do sitemap novas, mudadas
// (o <lastmod>) ou removidas desde o sitemap que estava no ar antes do deploy. A api.indexnow.org
// repassa a lista a todo buscador participante (Bing, Yandex, Naver, Seznam e outros).
// Mesmo desenho do Linkeza (apps/site/scripts/indexnow.mjs); lá o "antes" é a tag anterior, aqui o sitemap no ar.
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const HOST = 'pedrohenriquens.com.br'
// Pública de propósito: os buscadores leem em keyLocation para provar que o host é nosso. Só anuncia URLs nossas.
export const KEY = '3f7352293b3a6b1e1a1245dd5f262758'
export const ENDPOINT = 'https://api.indexnow.org/indexnow'

/** Cada <url> de um sitemap: o endereço e o <lastmod> ("" sem ele). */
export const entriesOf = (sitemap) =>
  new Map(
    [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, block]) => [
      /<loc>([^<]+)<\/loc>/.exec(block)?.[1] ?? '',
      /<lastmod>([^<]+)<\/lastmod>/.exec(block)?.[1] ?? '',
    ]),
  )

/**
 * O corpo JSON do envio: sem sitemap anterior, todas as URLs; com ele, as novas, as de <lastmod> mudado e as
 * removidas. Uma URL fora do host faria o IndexNow recusar a lista inteira (422).
 * @param {string} sitemap
 * @param {string | null} [previous]
 */
export function indexNowBody(sitemap, previous = null) {
  const now = entriesOf(sitemap)
  if (now.size === 0) throw new Error('indexnow: nenhuma URL no sitemap')
  const before = previous === null ? null : entriesOf(previous)
  const urlList =
    // Um "anterior" sem nenhuma URL (o curl trouxe outra coisa) vale como ausente.
    before === null || before.size === 0
      ? [...now.keys()]
      : [...[...now].filter(([loc, day]) => before.get(loc) !== day), ...[...before].filter(([loc]) => !now.has(loc))].map(([loc]) => loc)
  for (const url of urlList) if (!url.startsWith(`https://${HOST}/`)) throw new Error(`indexnow: ${url} não é de https://${HOST}/`)
  return { host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }
}

// Uso: node scripts/indexnow.mjs [sitemap-que-estava-no-ar.xml]. Sem o arquivo (o curl falhou), envia todas.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const previousFile = process.argv[2]
  const previous = previousFile && existsSync(previousFile) ? readFileSync(previousFile, 'utf8') : null
  if (previous === null) console.log('Sem o sitemap anterior: envia todas as URLs')
  const body = indexNowBody(readFileSync(new URL('../dist/sitemap.xml', import.meta.url), 'utf8'), previous)
  if (body.urlList.length === 0) {
    console.log('Nenhuma URL mudou desde o sitemap anterior: nada enviado')
    process.exit(0)
  }
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  })
  const line = `IndexNow respondeu ${response.status} para ${body.urlList.length} URLs`
  // 200: recebido. 202: recebido, a chave ainda não conferida (o primeiro envio).
  if (response.status !== 200 && response.status !== 202) {
    console.error(line)
    process.exit(1)
  }
  console.log(line)
}
