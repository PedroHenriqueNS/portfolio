---
summary: "Landing page de Cartão Bento, tarjeta de beneficios de salud: planes, aliados y contacto por WhatsApp. React, Vite, Tailwind CSS y Node.js."
seoTitle: "Cartão Bento: landing page en React con Google Tag Manager"
---

Landing page de **Cartão Bento**, una tarjeta de beneficios con descuentos en exámenes médicos, telemedicina y club de ventajas para familias de la zona oeste del Gran São Paulo.

La página compara los planes, muestra dónde usar la tarjeta, responde las dudas y lleva la conversación a **WhatsApp**, donde el equipo continúa la atención.

**Google Tag Manager** está bajo control completo, en la plataforma y en el código. En la plataforma, configuré el contenedor: etiquetas, activadores y variables de **Google Analytics 4**, **Microsoft Clarity** y **Meta Pixel**. En el código, los eventos de la página alimentan el dataLayer, y el contenedor solo se carga después de que el visitante acepta las cookies, con **Consent Mode v2**.

Las páginas se prerrenderizan en el build y las entrega un servidor propio en **Node.js**.

Hecho con **React 19**, **Vite**, **TypeScript** y **Tailwind CSS**, con pruebas automatizadas y despliegue con **Docker**.
