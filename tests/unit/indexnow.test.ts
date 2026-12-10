import { describe, expect, it } from 'vitest'
import { HOST, KEY, indexNowBody } from '../../scripts/indexnow.mjs'

const url = (path: string, day: string) => `<url><loc>https://${HOST}${path}</loc><lastmod>${day}</lastmod></url>`
const sitemap = (...urls: string[]) => `<urlset>${urls.join('')}</urlset>`

describe('indexNowBody', () => {
  it('sem sitemap anterior, envia todas as URLs com a chave e o keyLocation', () => {
    const body = indexNowBody(sitemap(url('/', '2026-11-27'), url('/en', '2026-11-27')))
    expect(body).toEqual({
      host: HOST,
      key: KEY,
      keyLocation: `https://${HOST}/${KEY}.txt`,
      urlList: [`https://${HOST}/`, `https://${HOST}/en`],
    })
  })

  it('com o anterior, envia só as novas, as de lastmod mudado e as removidas', () => {
    const before = sitemap(url('/', '2026-11-27'), url('/en', '2026-11-27'), url('/projetos/velho', '2026-11-27'))
    const now = sitemap(url('/', '2026-11-27'), url('/en', '2026-12-10'), url('/projetos/novo', '2026-12-10'))
    expect(indexNowBody(now, before).urlList).toEqual([`https://${HOST}/en`, `https://${HOST}/projetos/novo`, `https://${HOST}/projetos/velho`])
    expect(indexNowBody(now, now).urlList).toEqual([])
  })

  it('um anterior sem URL (o curl trouxe outra coisa) vale como ausente', () => {
    expect(indexNowBody(sitemap(url('/', '2026-11-27')), '<html>erro</html>').urlList).toEqual([`https://${HOST}/`])
  })

  it('recusa sitemap vazio e URL de outro host', () => {
    expect(() => indexNowBody('<urlset></urlset>')).toThrow()
    expect(() => indexNowBody('<urlset><url><loc>https://outro.com/</loc></url></urlset>')).toThrow()
  })
})
