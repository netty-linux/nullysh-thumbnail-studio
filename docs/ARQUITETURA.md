# Arquitetura 2.0

## Cena e renderização

`src/core/scene.ts` valida cenas e camadas com Zod. `renderer.ts` desenha a mesma cena no Canvas do navegador e no @napi-rs/canvas do servidor/CLI. Textos, imagens, máscaras, crop, formas, grupos, blend e efeitos permanecem dados editáveis. O editor antigo mantém o renderer anterior por compatibilidade.

`src/creative` contém briefing, 12 direções, estratégias de título, ajuste inicial de tipografia, harmonias, variações com semente e avaliação heurística. O ajuste inicial é conservador; a quebra final usa métricas reais da fonte. Alertas verificam contraste com fundo-base, tamanho em vitrine, possível excesso, limites e sobreposição de caixas. Não equivalem a avaliação estética por modelo ou previsão de vendas.

`src/editor` implementa ponteiros, propriedades, árvore, biblioteca, máscaras, mockups, revisão e exportação. Grupos são planos. Perspectiva significa inclinação 2D, não câmera 3D. Efeitos estilizados não substituem um editor fotográfico especializado.

## Persistência

IndexedDB versão 1 guarda projetos, assets, versões e metadados. A cena é campo opcional do JSON portátil versão 1; documentos anteriores continuam compatíveis. Revisões otimistas detectam conflitos. Quota e erros aparecem ao usuário. Blobs usam hash, histórico de estados é limitado e versões preservam seus ativos.

SQLite guarda a automação Node. `sceneAssets.ts` valida cabeçalhos, deduplica PNG/JPEG/WebP em BLOBs e hidrata referências. Projeto e assets são gravados em transação. A fila tem concorrência 1. Na reabertura, lotes incompletos viram interrompidos para reenvio determinístico. Não há sincronização automática com IndexedDB.

## Visão e provedores

Worker ONNX WASM local: U2NETP para objetos/ilustrações, MODNet para retratos no fluxo clássico e YOLOS-tiny para categorias. Anime pode não ser reconhecido; pincel e original continuam disponíveis. Nenhuma foto é enviada a terceiros pelo motor local.

Codex recebe briefing como dado, em diretório temporário, ignorando configuração de usuário e com ambiente filtrado e modo read-only. Resposta validada entra no motor local. Há timeout de 90 segundos e cancelamento da árvore criada no Windows. Testes usam processo mock; não foi chamada a conta do usuário.

ComfyUI tem estado de indisponibilidade e ponto de configuração reservado. Workflow, bindings e modelos exigem integração específica. Não há backend ComfyUI funcional nesta versão.

## Distribuição e acesso

Express escuta em 127.0.0.1 por padrão. `/api/v1` exige chave e recusa IP, Host e Origin externos. No Render, a automação fica desligada. Rotas novas não recebem shell ou caminhos livres. A CLI lê arquivos indicados pelo operador. Rotas MCP históricas são preservadas separadamente.

Tauri embute aplicação e recursos. A janela não recebe shell ou disco arbitrário. A API Node não é sidecar. WebView2 e navegador têm armazenamentos separados. Nenhum build publica automaticamente.
