# API local e CLI

## Ativar a API

Copie `.env.example` para `.env` somente se ainda não tiver esse arquivo. Mantenha HOST=127.0.0.1. Gere uma chave no seu próprio terminal:

```powershell
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Coloque o valor em `STUDIO_API_TOKEN` no `.env`, sem enviá-lo ao chat. Reinicie `npm start`. A API exige `Authorization: Bearer SUA_CHAVE_LOCAL` em todas as rotas. A interface guarda a chave de conexão apenas na memória da janela. Não há chave no pacote entregue. No Render, `/api/v1` permanece desativada.

## Rotas

Prefixo: `http://127.0.0.1:3000/api/v1`. JSON até 25 MB. Erros: 400 schema, 401 chave, 403 origem/IP externo, 422 operação, 503 automação desativada. Consulte `/openapi.json` para os schemas.

| Método | Caminho | Resultado |
| --- | --- | --- |
| GET | /health | Estado e versão |
| GET | /capabilities | Capacidades reais |
| GET | /styles | 12 direções |
| GET | /templates | Contratos de layout |
| GET | /characters | Duas artes existentes |
| GET | /projects | Projetos SQLite, sem imagens |
| GET | /projects/:id | Cena com imagens incorporadas |
| POST | /projects | Salva `{name,scene}` |
| POST | /briefs/analyze | Normaliza briefing; provedor local |
| POST | /creatives/generate | Gera/salva cenas com briefing, count e seed |
| POST | /creatives/regenerate | Mesmo contrato, com base e locks opcionais |
| POST | /creatives/evaluate | Alertas heurísticos de `{scene}` |
| POST | /creatives/export | PNG/WebP base64, dimensões e MIME |
| POST | /mockups/generate | Grupo editável de `{source,kind}` |
| POST | /batches | Enfileira `{products:[{brief,count,seed}]}` |
| GET | /jobs/:id | Status, progresso, projetos e erro |
| POST | /jobs/:id/cancel | Cancela o lote próprio |
| GET | /providers | Detecção e disponibilidade |
| POST | /director/codex | Direção estruturada opcional |

Exemplo de geração:

```json
{"brief":{"name":"Guia de composição","benefit":"Organize suas ideias","included":["PDF","Exercícios"]},"count":6,"seed":42}
```

Resposta: lista de `{spec,project}`. `spec.scene` continua editável; `project.id` identifica a gravação. Exportação: `{scene,format:"png",scale:1}` (scale 1 ou 2). Interface suporta também JPG e 3×; SVG é restrito a cenas simples. Limite de rasterização: 48 megapixels.

Travas: `title`, `character`, `product`, `palette`, `position`, `style`. Aplicam-se a camadas semanticamente correspondentes das direções do motor; estilo custom/legacy não pode ser travado como direção automática. Propriedades manuais da cena não são reconstruídas por IA.

Mockup: source é PNG/JPEG/WebP incorporado. Kinds: book, box, laptop, tablet, phone, browser, stack, course, prompt-pack, bundle. Modelos stack/bundle repetem a imagem e identificam isso. Nenhuma rota aceita arquivos arbitrários do computador.

## Fila e recuperação

Concorrência 1, até cinco lotes pendentes, 30 produtos por lote e 24 variações por produto. A fila da API fabrica cenas/projetos SQLite; a exportação é uma chamada separada. Estados: queued, running, complete, cancelled, interrupted, error. Após reinício, lotes incompletos viram interrupted: reenvie o mesmo briefing/semente para recriar. Projetos já concluídos são preservados; o reenvio cria novos IDs.

A fila da interface funciona sem API e produz ZIP. Guarda o briefing de recuperação localmente. Depois de interrupção, recupera o briefing e recria o lote completo deterministicamente; não promete retomar um ZIP parcial perdido.

## CLI

Execute na pasta do projeto. `npm run cli -- ...` é conveniente para pessoas. Para agentes, prefira a saída JSON sem o cabeçalho do npm:

```powershell
node bin/nullysh.mjs doctor
node bin/nullysh.mjs styles list
node bin/nullysh.mjs characters list
node bin/nullysh.mjs generate --brief examples/manifest.json --count 6 --seed 42
node bin/nullysh.mjs projects
node bin/nullysh.mjs evaluate --project ID
node bin/nullysh.mjs export --project ID --format png --output work/thumbnail.png
node bin/nullysh.mjs project-export --project ID --output work/projeto.nullysh.json
node bin/nullysh.mjs mockup --input caminho/guia.pdf
node bin/nullysh.mjs batch --input examples/products.csv
```

Sucesso: `{ok:true,data:...}`. Erro: `{ok:false,error:...}` em stderr, código 1. Node pode emitir o aviso experimental do SQLite em stderr; ele não altera o JSON de stdout. O CLI não exige token porque é um processo local operado pelo usuário. Imagens reais e PDFs são lidos apenas quando indicados em `--input`.

## Codex opcional

Use o login oficial já configurado no Codex CLI. Ative `STUDIO_ENABLE_CODEX=1`; se necessário, indique `STUDIO_CODEX_ENTRY` para o `bin/codex.js`. Não use cookies ou tokens de sessão. O diretório temporário é isolado, o processo tem timeout de 90 segundos e cancelamento. A saída é validada antes de virar camadas. O uso pode consumir os limites da conta do usuário; a geração local continua disponível.

ComfyUI: estado de indisponibilidade explícito; não há workflow funcional incluído. Sua ativação precisa de implementação específica para modelos e bindings aprovados. Nenhum modelo pago ou acesso ilimitado é presumido.
