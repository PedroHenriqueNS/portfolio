import type { APIRoute } from 'astro'
import { HREFLANG, LOCALES } from '@/i18n/locales'
import { alternates, homePath, projectPath } from '@/i18n/routes'
import { PROJECTS } from '@/data/projects'
import { SITE } from '@/lib/seo'
import { homeLastmod, projectLastmod } from '@/lib/lastmod'

/** As 54 páginas indexáveis (home e projetos nos três idiomas), cada uma com suas alternativas e a data do último commit do seu texto. */
export const GET: APIRoute = () => {
  const pages = LOCALES.flatMap((l) => [
    { path: homePath(l), lastmod: homeLastmod(l) },
    ...PROJECTS.map((p) => ({ path: projectPath(l, p.slug), lastmod: projectLastmod(l, p.slug) })),
  ])
  const entries = pages.map(({ path, lastmod }) => {
    const alts = alternates(path)
    return [
      '  <url>',
      `    <loc>${SITE}${path}</loc>`,
      ...LOCALES.map((l) => `    <xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${SITE}${alts[l]}" />`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${alts['pt-br']}" />`,
      ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
      '  </url>',
    ].join('\n')
  })
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
