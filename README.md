# Nullysh Creative Studio 2.0 beta

Estúdio local de thumbnails e criativos comerciais. Edição por camadas, 20 direções visuais, variações determinísticas, Gray Seller transparente, mockups e exportação real. Funciona sem assinatura de IA. O editor anterior continua em **Editor clássico**.

## Abrir

No pacote Windows, abra `Nullysh-Creative-Studio.exe`. Usa o WebView2 do Windows e salva projetos no armazenamento do aplicativo. A API e a CLI são opcionais, executadas pelo projeto Node separadamente.

Pelo código-fonte, instale **Node 24** e execute na pasta do projeto:

```powershell
npm ci
npm run build
npm start
```

Abra http://127.0.0.1:3000. Para desenvolvimento, `npm run dev`. A primeira preparação baixa os modelos de visão para `public/models`; U2NETP é conferido por SHA-256. Fontes e runtime WASM são locais. O motor de visão não envia imagens a serviços externos.

## Criar

1. Abra **Templates**: 20 direções e 11 composições anteriores.
2. **Direção criativa** reúne criação rápida, lote, catálogo A/B e Codex opcional. Informe nome, benefício e conteúdo real; gere 6, 12 ou 24 variações.
3. Edite uma arte ou salve-a nos favoritos. Selecione objetos na tela ou na árvore, arraste, redimensione, gire, agrupe, alinhe, oculte, bloqueie e reordene. Shift seleciona vários. Ctrl+Z/Y desfaz/refaz, Ctrl+S salva, Ctrl+D duplica. Alt+arraste desloca a visualização ampliada.
4. **Biblioteca de assets** tem retrato oficial, Gray Seller isolado com alpha e formas vetoriais. Há taxonomia para 30 poses e 20 expressões; existem três artes, não centenas de combinações prontas.
5. Numa imagem, use **Remover fundo automaticamente**. O original permanece intacto. O detector informa categorias quando há confiança; a máscara localiza o assunto mesmo sem categoria. **Enquadrar assunto detectado** aplica crop não destrutivo. O pincel manual remove/restaura áreas.
6. **Produção · PDF · revisão · exportar** importa a primeira página real de PDF, cria apresentações em dez modelos, mostra a vitrine em 320/160 px e aponta problemas técnicos. Exporte PNG/JPG/WebP em 1×/2×/3×; SVG somente em cenas compatíveis.

Mockups são composições 2D/2,5D. Stack/bundle repetem o mesmo arquivo escolhido e indicam isso na arte. Sem arquivo real de produto, a geração identifica a capa como **MOCKUP CONCEITUAL**.

## Dados e recuperação

Há autosave, 30 versões e histórico limitado a 50 estados. **Projeto JSON** cria backup portátil com imagens incorporadas. IndexedDB guarda projetos e blobs deduplicados. A galeria anterior é importada sem apagar o original. Navegador e desktop têm armazenamentos separados: transfira documentos por JSON.

A API/CLI usam SQLite em `work/studio-data`, com imagens deduplicadas em BLOBs e gravação transacional. `STUDIO_DATA_DIR` muda o local. O banco da automação é separado do IndexedDB; não há sincronização automática entre eles.

## Automação e IA

Leia [API e CLI](docs/AUTOMACAO.md), [Arquitetura](docs/ARQUITETURA.md) e [Skill](docs/SKILL-INTEGRACAO.md). A API local exige Bearer token e fica desligada sem configuração. Esta atualização não publica produtos nem usa o Basefy MCP.

O diretor local usa regras explícitas. Reconhece aumentar título, reduzir texto, espelhar imagem e fundo claro/escuro. Codex é opcional, com resposta validada, timeout e cancelamento; a autenticação permanece no CLI oficial. ComfyUI fica identificado como indisponível sem integração específica de workflow/modelos; não há geração simulada.

## Verificar e empacotar

```powershell
npm run lint
npm test
npm run build
npm run cli -- doctor
npm run desktop:build -- --no-bundle
```

O build desktop requer Rust e ferramentas C++ do Windows. O executável sai em `src-tauri/target/release`. Esta é uma beta sem instalador assinado. Cobertura e limites estão no [Relatório 2.0](RELATORIO-2.0.md).

## Coleção Elite YouTube

Oito templates 16:9: Extreme Viral, Cinematic Premium, Minimalist Hero, Curiosity Driven, Anime UGC Premium, Contrast Story, Impossible Scale e Spotlight Reveal. Abra Templates ou escolha a coleção Elite na Direção criativa. Informe até quatro palavras no campo de texto curto. As cenas de 1920 × 1080 exportam em 3840 × 2160 usando 2×.

Os objetos, fundos e poses incluídos são ilustrativos. Substitua-os pelas fotos reais do produto; a comparação aceita duas imagens locais. Textos, imagens e formas continuam editáveis por camadas. São composições determinísticas: não prometem CTR nem simulam provas de resultados.

Na API de geração, use `collection: "elite"`; na CLI, `--collection elite`. O brief aceita `thumbnailText`, `image` e `secondaryImage`.
