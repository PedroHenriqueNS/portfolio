---
summary: "Landing page do Cartão Bento, cartão de benefícios de saúde: planos, parceiros e contato pelo WhatsApp. React, Vite, Tailwind CSS e Node.js."
seoTitle: "Cartão Bento: landing page em React com Google Tag Manager"
---

Landing page do **Cartão Bento**, um cartão de benefícios com descontos em exames, telemedicina e clube de vantagens para famílias da região oeste da Grande São Paulo.

A página compara os planos, mostra onde usar o cartão, responde às dúvidas e leva a conversa para o **WhatsApp**, onde a equipe continua o atendimento.

O **Google Tag Manager** está sob controle completo, na plataforma e no código. Na plataforma, configurei o contêiner: tags, acionadores e variáveis do **Google Analytics 4**, do **Microsoft Clarity** e do **Meta Pixel**. No código, os eventos da página alimentam o dataLayer, e o contêiner só carrega depois do aceite dos cookies, com **Consent Mode v2**.

As páginas são pré-renderizadas no build e entregues por um servidor próprio em **Node.js**.

Feito em **React 19** com **Vite**, **TypeScript** e **Tailwind CSS**, com testes automatizados e deploy com **Docker**.
