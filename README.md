# Nullysh Creative Studio 2.0 — Foundation

AI-Powered Commercial Design Engine. Primeira etapa funcional da evolução do Thumb Maker; não é a implementação completa das sete fases do briefing.

## Executar no Windows, Linux ou macOS

Requer Node.js 22.9 ou posterior. Não exige chave de IA para usar o editor.

```sh
npm ci
npm run dev
```

Abra `http://127.0.0.1:3000`. A primeira execução prepara os modelos abertos U2NETP, MODNet e YOLOS, com versões fixas e verificação SHA-256. Precisa de rede para baixar dependências e aproximadamente 40 MB de modelos. As análises de imagem rodam no navegador, com até 1600 px no lado maior. Fontes da interface são incluídas localmente.

```sh
npm run build
npm start
npm run lint
npm test
```

`PORT` define a porta e `HOST` o endereço de escuta. O padrão local é `127.0.0.1`. No Render, o ambiente `RENDER` habilita a escuta pública necessária para o serviço web. Não foi feita publicação desta etapa automaticamente.

## O que funciona nesta etapa

- Dashboard de projetos com prévias reais, busca, favoritos, duplicação e onze templates anteriores.
- Workspace com nome do projeto, autosave, undo/redo de composição e histórico das últimas 30 gravações.
- Persistência IndexedDB com imagens em blobs separados, deduplicação por hash e transações atômicas.
- Verificação de revisão impede sobrescrever alterações feitas por outra aba.
- Projetos JSON portáteis, importados sempre como novas cópias e validados por schema.
- Importação idempotente da galeria antiga, sem apagar o `localStorage` original. Novas artes salvas no editor clássico são importadas ao voltar.
- Tema claro/escuro, Ctrl+K, referências de Brand Kit e retrato oficial do Gray Seller.
- Exportações PNG/WebP 2× e registro local do histórico de exportações.
- Templates, proporções, stickers, preview, motor de recorte/detecção e MCP anteriores preservados.

Os projetos pertencem à origem do navegador: porta, domínio e perfil fazem diferença. Não são sincronizados entre computadores. Exporte `.nullysh.json` antes de limpar dados do navegador ou mudar de origem. Em caso de falha de armazenamento, o app mostra erro e não declara o projeto salvo. O navegador pode remover armazenamento local; o JSON é o backup portátil.

## Arquitetura

- `src/studio/contracts.ts`: contrato de projeto portátil e validação.
- `src/studio/projectRepository.ts`: banco, blobs, migração e controle de revisão.
- `src/studio/history.ts` e `useProjectSession.ts`: histórico de edição e fila de autosave.
- `StudioShell`, `Dashboard`, `Workspace`, `LibraryPanels`: interface modular com componentes existentes.
- `src/LegacyStudio.tsx`: editor clássico preservado.
- `src/utils/canvasRenderer.ts` e `server/nodeCanvasRenderer.ts`: renderizadores anteriores. Unificar a futura árvore de cena antes de criar a nova CLI.
- `src/utils/vision.worker.ts`: recorte e detecção existentes, fora da thread principal.

IndexedDB usa schema 1, com stores `projects`, `assets`, `versions` e `meta`. Configurações pequenas de tema, Brand Kit e histórico de exportações ficam em `localStorage`. Imagens de projetos são armazenadas como blobs, com referências `asset:hash`. Versões preservam referências aos mesmos assets. Coleta de assets órfãos ainda não foi implementada.

## API, CLI, desktop e IA

A API v1, CLI `nullysh`, Tauri/SQLite desktop e providers de IA são etapas futuras. Não há comando de geração ou integração com Codex/ComfyUI simulados. A API e MCP legados continuam disponíveis conforme o código anterior; esta etapa não muda seus contratos nem cria integração com a loja Basefy.

O Brand Kit é um cadastro de referência nesta fase, sem aplicação automática da paleta. A interface ainda edita parâmetros de composição; não há árvore genérica de camadas, seleção múltipla ou novas poses do personagem.

## Testes e continuidade

Consulte `QA-FOUNDATION.md` e `UPGRADE-2.0.md`. O backlog cobre editor em camadas, doze direções artísticas, mockups/PDF, pincel de máscara, avaliação visual real, IA opcional, API/CLI/fila, integração de manifesto e desktop. As seis peças demonstrativas do produto ALIEN PROMPT ENGINEERING dependem dessas próximas etapas e da conferência dos arquivos reais do produto.

Licenças de fontes, modelos e runtime em `public/licenses` e `VISION-NOTICES.md`.
