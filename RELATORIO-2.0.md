# Relatório de entrega — 2.0.0-beta.1

Data da entrega: 02/12/2026. Versão local; publicação remota é uma operação separada.

## Cobertura das sete etapas

| Etapa | Implementação entregue |
| --- | --- |
| 1 · Foundation | Dashboard, tema claro/escuro, projetos, busca, favoritos, duplicação, importação, autosave, versões e migração da galeria anterior |
| 2 · Editor | Canvas real, texto/imagem/forma/grupo, seleção múltipla, transformação, alinhamento, ordem, visibilidade, bloqueio, grid, área segura, réguas horizontais, zoom/pan, undo/redo, fontes locais e exportação |
| 3 · Motor criativo | 12 direções com geometria própria, briefing, títulos baseados em fatos fornecidos, sementes, variações, travas semânticas, ajuste de tipografia, paletas extraídas e harmonias |
| 4 · Personagem/produto | Retrato preservado, novo Gray Seller RGBA, biblioteca pesquisável/favoritos, taxonomia de poses/expressões, máscaras, detecção, crop, PDF real, dez apresentações de mockup e Brand Kit |
| 5 · Inteligência | Diretor local explícito, adaptação opcional do Codex com schema, alertas técnicos, prévia 320/160 px, comandos locais e registro de resultados A/B fornecidos pelo usuário |
| 6 · Automação | API localhost com chave, OpenAPI, CLI estruturada, SQLite com BLOBs deduplicados, fila sequencial/cancelamento/recuperação, JSON/CSV/manifestos e ZIP por produto |
| 7 · Entrega | Build web e desktop Windows, captura real da janela, testes automatizados, revisão de fluxo no navegador, demonstrações PNG, código, exemplos e documentação |

As etapas têm implementação utilizável, com os limites abaixo. A beta não representa todos os recursos de um editor gráfico completo nem uma integração de IA ilimitada.

## Verificações executadas

- TypeScript estrito: aprovado.
- Suíte automatizada: **18 testes aprovados**, sem falhas ou testes ignorados. Inclui renderização das 12 direções após redução de resolução; PNG; SVG compatível; grupos/transformações; contratos; histórico; IndexedDB; SQLite/reabertura/deduplicação; origem/autorização da API; geração/exportação; fila cancelada; CLI com lote CSV; detector/heurísticas; diretor Codex com processo mock.
- Build Vite: concluído. PDF e visão usam workers separados; PDF é carregado sob demanda. O build informa chunk principal acima de 500 kB; não foi inventado um benchmark de FPS ou tempo de resposta.
- Desktop Windows x64: compilado em release com Tauri. Uma build intermediária abriu e teve o dashboard conferido visualmente; essa captura nativa acompanha a entrega. O executável final também iniciou, mas o Computer Use recusou o acesso à sua janela por falta de permissão. O usuário escolheu conferir a versão Windows manualmente. Não se afirma teste completo dos downloads/inputs nativos. As interações correspondentes foram verificadas no navegador.
- Navegador: importação de cena editável, edição de texto, salvar, desfazer/refazer, geração de seis previews distintos sem alertas de erro e importação/salvamento de uma página real de PDF. Os dados antigos de QA continuaram presentes.
- CLI: geração, consulta, avaliação, PNG e lote CSV testados em processos reais; PDF de QA convertido em camada PNG real.
- Visão: o adaptador novo foi verificado com uma imagem real de QA: detecção de categorias, recomendação de comparação, máscara aplicada, crop do assunto e pincel. Um pixel com alpha 242 passou a 0 após a pincelada, e a máscara foi salva. Não há alegação de reconhecimento perfeito de anime.
- Fontes: Inter Variable, Space Grotesk Variable e JetBrains Mono Variable conferidas como carregadas antes do desenho. Editor sem overflow horizontal nas larguras de 390 e 1440 px.

Os arquivos de conferência distinguem captura de tela nativa, render da interface via impressão e imagens exportadas pelo motor. Não são mockups da interface apresentados como screenshots.

## Demonstração ALIEN PROMPT ENGINEERING

Foram produzidos seis PNGs 1600 × 1200 e projetos JSON editáveis: Alien Cyberpunk, Minimalist Premium, Viral UGC, Swiss Editorial, Dark Luxury e Technical Protocol. Gray Seller aparece em algumas composições. Há um comparativo das seis artes.

Os fatos vêm do briefing do usuário: guia, 14 módulos, ÓRBITA, 14 prompts editáveis, exercícios e planilha. Os arquivos reais desse produto não foram encontrados nas pastas locais pesquisadas. Portanto, as capas de demonstração são identificadas como conceituais; o PDF de QA serve apenas para verificar a importação, não como produto comercial.

## Limites e backlog preciso

1. **ComfyUI**: estado de indisponibilidade implementado; não há workflow funcional incluído. Falta integrar um grafo e modelos de referência escolhidos pelo usuário. Nenhum resultado é simulado.
2. **Codex real**: instalação detectável e adaptador implementado; contrato testado com processo mock. Não houve chamada de modelo na conta do usuário. Ativação é local e opcional.
3. **Assets**: duas artes reais. As 30 poses e 20 expressões são taxonomia expansível, sem artes inexistentes anunciadas como prontas.
4. **Mockups e efeitos**: apresentações 2D/2,5D. Não há câmera 3D, projeção livre em quatro cantos ou simulação física. A aberração cromática é estilizada por cópias coloridas; alguns efeitos são aproximações gráficas. Stack/bundle repetem a mesma imagem e informam isso.
5. **PDF**: importação da primeira página; não há seletor multipágina nem montagem automática de um livro completo.
6. **Texto e avaliação**: ajuste inicial e alertas são heurísticos. Contraste usa o fundo-base, não análise de todos os pixels após blend. SVG simples depende das fontes ao reabrir. Grupos são planos; clipping avançado e hierarquia aninhada ficam para evolução.
7. **Dados**: SQLite da automação e IndexedDB do editor são separados. Não existe sincronização automática. Recuperação de lote recria a produção com a mesma semente, não recupera um ZIP parcial em memória.
8. **Desktop**: executável portátil beta, sem instalador assinado; usa WebView2. Automação Node é separada; a conexão do Codex pela interface deve ser usada na versão web localhost servida pelo Node. Ainda requer rodada manual de uso prolongado e validação dos diálogos nativos de arquivo/download.
9. **UI avançada**: réguas/guia básicos, recorte por assunto e pintura de máscara; não há editor de caminhos vetoriais, guias arbitrárias ou transformação livre equivalente a software de desktop especializado.

## Preservação

Editor clássico, templates anteriores, galeria e contratos MCP históricos preservados. A atualização não executou operações na loja Basefy. O pacote não contém chaves de produção ou banco de dados do usuário. Há backup do código anterior e registro dos arquivos alterados.
