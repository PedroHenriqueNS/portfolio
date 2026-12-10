import type { APIRoute } from 'astro'
import * as m from '@/paraglide/messages.js'
import { homePath, projectPath } from '@/i18n/routes'
import { EXPERIENCES, isCurrentRole, xpKey } from '@/data/experiences'
import { TECH } from '@/data/tech'
import { CONTACTS } from '@/data/site'
import { getProjects, isPublic, type Project } from '@/lib/projects'
import { formatPeriod } from '@/lib/format'
import { NAME, SITE } from '@/lib/seo'
import { SKILL_GROUPS, SKILLS } from '@/data/skills'
import { homeSources, lastVisibleChange } from '@/lib/lastmod'

const locale = 'pt-br'
type Message = (inputs: object, options: { locale: typeof locale }) => string
const msg = (key: string) => (m as unknown as Record<string, Message>)[key]({}, { locale })

/** Resumo em Markdown para assistentes de IA (https://llmstxt.org), em português, com links para EN e ES. */
export const GET: APIRoute = async () => {
  const updated = lastVisibleChange([...homeSources(locale), 'src/pages/llms.txt.ts'])
  const projects = await getProjects(locale)
  const project = (p: Project) => {
    const links = [isPublic(p.projectUrl) && `site: ${p.projectUrl}`, isPublic(p.repoUrl) && `código: ${p.repoUrl}`]
      .filter(Boolean)
      .join(' · ')
    const stack = p.stack.map((t) => TECH[t].title).join(', ')
    return `- [${p.title}](${SITE}${projectPath(locale, p.slug)}): ${p.summary} Stack: ${stack}.${links ? ` (${links})` : ''}`
  }
  const experience = EXPERIENCES.flatMap((e) => {
    const company = e.company || msg(xpKey(e.id, 'company'))
    return e.roles.map((r) => {
      const period = formatPeriod({ ...r, current: isCurrentRole(e, r) }, locale)
      return `- **${msg(xpKey(r.id, 'role'))}, ${company}** (${e.location}, ${period}): ${msg(xpKey(r.id, 'summary'))} Stack: ${r.stack.join(', ')}.`
    })
  })

  // A mesma lista da seção Skills da home, na mesma ordem e com os mesmos grupos.
  const skills = SKILL_GROUPS.map((g) => `- ${msg(`skills_${g}`)}: ${SKILLS.filter((s) => s.group === g).map((s) => s.title).join(', ')}`)

  const text = `# ${NAME}

> ${m.hero_role({}, { locale })} em Carapicuíba, SP (Grande São Paulo), com mais de 5 anos de experiência em TypeScript: React, Next.js, React Native, Node.js e NestJS, na AWS. Fundador do Linkeza. Português nativo, inglês avançado.

${m.contact_open({}, { locale })}

${updated ? `Atualizado em ${updated}. ` : ''}Fonte: ${SITE}/

## Outros idiomas

O mesmo conteúdo, adaptado, em inglês e em espanhol; cada projeto tem o mesmo slug nos três idiomas.

- English: ${SITE}${homePath('en')} (projetos: ${SITE}${projectPath('en', '<slug>')})
- Español: ${SITE}${homePath('es')} (proyectos: ${SITE}${projectPath('es', '<slug>')})

## Contato

- E-mail: ${CONTACTS.email.href.replace('mailto:', '')}
- WhatsApp: +55 11 97016-8417
- GitHub: ${CONTACTS.github.href}
- LinkedIn: ${CONTACTS.linkedin.href}
- Currículo em português (PDF): ${SITE}/curriculo_PedroHenrique.pdf
- Resume in English (PDF): ${SITE}/resume_PedroHenrique_EN.pdf

## Experiência

${experience.join('\n')}

## Formação

- Bacharelado em Ciência da Computação, Universidade Anhembi Morumbi (2025)
- Técnico em Telecomunicações, ITB Brasílio Flores de Azevedo

## Competências

${skills.join('\n')}

## ${m.skills_how_label({}, { locale })}

${m.skills_how({}, { locale })}.

## Projetos em destaque

${projects.filter((p) => p.featured).map(project).join('\n')}

## Outros projetos

${projects.filter((p) => !p.featured).map(project).join('\n')}
`
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
