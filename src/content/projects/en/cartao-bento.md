---
summary: "Landing page for Cartão Bento, a health benefits card: plans, partners and contact through WhatsApp. React, Vite, Tailwind CSS and Node.js."
seoTitle: "Cartão Bento: React landing page with Google Tag Manager"
---

Landing page for **Cartão Bento**, a benefits card with discounts on medical exams, telemedicine and a perks club for families in the western part of Greater São Paulo.

The page compares the plans, shows where the card can be used, answers common questions and takes the conversation to **WhatsApp**, where the team carries on.

**Google Tag Manager** is under full control, on the platform and in the code. On the platform, I set up the container: tags, triggers and variables for **Google Analytics 4**, **Microsoft Clarity** and **Meta Pixel**. In the code, page events feed the dataLayer, and the container only loads after the visitor accepts cookies, with **Consent Mode v2**.

Pages are prerendered at build time and delivered by a custom **Node.js** server.

Built with **React 19**, **Vite**, **TypeScript** and **Tailwind CSS**, with automated tests and **Docker** deployment.
