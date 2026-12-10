import { describe, expect, it } from 'vitest'
import { checkLlms } from '../../scripts/check-dist.mjs'

const messages = { skills_how: 'Claude Code com subagentes', contact_open: 'Aberto a vagas CLT ou PJ.' }
const home = [
  '<span class="sk-text" data-astro-cid-x>Next.js</span><span class="sk-text">C#</span><span class="sk-text">Git / GitHub</span>',
  '<p>Claude Code com subagentes</p><p class="ct-open">Aberto a vagas CLT ou PJ.</p>',
].join('')
const llms = (skills: string, extra = '\n## Como trabalho\n\nClaude Code com subagentes.\n') =>
  `# P\n\nAberto a vagas CLT ou PJ.\n\n## Competências\n\n${skills}\n${extra}`

describe('checkLlms', () => {
  it('passa quando o llms.txt lista as competências da home, na ordem, com o "Como trabalho" e o que procura', () => {
    expect(checkLlms(llms('- Destaques: Next.js\n- Backend: C#, Git / GitHub'), home, messages)).toEqual([])
  })

  it('acusa uma competência que falta, sobra ou troca de ordem', () => {
    expect(checkLlms(llms('- Destaques: Next.js\n- Backend: C#'), home, messages)).toHaveLength(1)
    expect(checkLlms(llms('- Destaques: Next.js, DDD\n- Backend: C#, Git / GitHub'), home, messages)).toHaveLength(1)
    expect(checkLlms(llms('- Backend: C#, Git / GitHub\n- Destaques: Next.js'), home, messages)).toHaveLength(1)
  })

  it('acusa o "Como trabalho" ou o que procura fora de um dos dois', () => {
    expect(checkLlms(llms('- Destaques: Next.js\n- Backend: C#, Git / GitHub', ''), home, messages)).toEqual(['llms.txt: falta "Claude Code com subagentes"'])
    expect(checkLlms(llms('- Destaques: Next.js\n- Backend: C#, Git / GitHub'), home.replace('Aberto a vagas CLT ou PJ.', ''), messages)).toEqual([
      'index.html: falta "Aberto a vagas CLT ou PJ."',
    ])
  })
})
