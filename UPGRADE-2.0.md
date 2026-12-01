# Creative Studio 2.0 — plano e auditoria

## Estado de partida

React 19 + Vite + TypeScript, Express, canvas no navegador e renderizador Node, presets tipados, galeria/presets em localStorage, MCP existente e três modelos ONNX executados em worker. O editor não possui árvore genérica de objetos: texto, mockup e stickers são parâmetros de composição. As imagens base64 na galeria podem atingir a cota do localStorage; não existe modelo de projeto, histórico persistente nem salvamento automático.

## Etapa atual: Foundation executável

Criar dashboard e workspace de projetos sobre os componentes existentes, persistir projetos/imagens em IndexedDB com transações e blobs separados, migrar galeria sem apagá-la, adicionar autosave com debounce e tratamento de falha, histórico/undo/redo, pesquisa, favoritos, importação/exportação JSON e prévias reais. Nenhuma mudança na loja Basefy ou integração paga. O editor anterior permanece acessível.

## Próximas etapas, por dependência

2. Modelo genérico de cena/camadas e manipulação com transformação, seleção múltipla, grupos e máscaras; renderer compartilhado UI/CLI.
3. Doze direções artísticas e geração determinística com seeds, tipografia e avaliação de colisões/contraste.
4. Biblioteca de poses isoladas de verdade, mockups com páginas PDF, refinamento manual de máscara e brand kits extensíveis.
5. Diretor criativo com schemas, providers opcionais e prévia de marketplace; não simular IA conectada.
6. API v1 local autenticada, CLI e filas recuperáveis, importador de manifesto da skill.
7. E2E, exportações por resolução, desktop Tauri/SQLite quando necessário, desempenho e empacotamento.

Tauri, editor genérico de camadas, IA generativa, API v1/CLI nova e as seis peças do produto demonstrativo não são declarados concluídos nesta etapa. O briefing ALIEN PROMPT ENGINEERING é fornecido pelo usuário e ainda precisa de conferência dos arquivos reais antes de promessas comerciais.
