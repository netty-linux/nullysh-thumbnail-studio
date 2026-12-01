---
title: Nullysh Thumbnail Studio
emoji: 🎨
colorFrom: blue
colorTo: purple
sdk: docker
app_port: 7860
pinned: false
---

<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

## Templates e motor de composição Nullysh — dezembro/2026

- Seis novas composições, incluindo Gray Seller Órbita, Dev e Spotlight.
- Três opções tipográficas, três novos fundos vetoriais e faixa neon.
- Personagem oficial disponível sem upload, com posições esquerda/centro/direita.
- Em **Fundo → Mockup do produto → Motor de composição**, escolha objetos/ilustrações ou retratos, analise a imagem e compare as duas thumbnails antes de aplicar.
- A identificação de objetos oferece assuntos para escolher. A opção de ajustar composição aplica o recorte, centraliza a imagem dentro de sua área, remove rotação e usa aura roxa.
- O original pode ser restaurado. Cancelar, mudar a imagem ou sair da seção encerra a análise em andamento.
- A segmentação e detecção rodam em um worker no navegador. As imagens não vão para uma API de visão. Os modelos e o runtime são servidos pelo próprio app, com até 1600 px no lado maior do recorte.
- Sugestões são heurísticas de ocupação e detalhes no fundo, não avaliações estéticas profissionais. Anime, cabelo, dedos, transparências e textos exigem inspeção visual.

`npm install` e `npm run dev` iniciam localmente. `npm run build` prepara os modelos abertos de versões fixas e valida os pesos por SHA-256 antes de construir o app; o primeiro build precisa de rede. Os diretórios gerados `public/models` e `public/onnx` não devem ser enviados ao Git. A configuração Render existente continua executando `npm install && npm run build`.

Validação: `npm run lint`, `node --import tsx --test vision-analysis.test.ts`, `node --import tsx check-templates.ts`. Licenças, modelos e limitações: [VISION-NOTICES.md](VISION-NOTICES.md).

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/4845e4f8-1f31-4cd1-856d-6ec5a9c598fa

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
