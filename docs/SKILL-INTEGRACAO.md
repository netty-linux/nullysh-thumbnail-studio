# Nullysh Product Studio → Creative Studio

A Skill fabrica produto e entregáveis; o Studio produz a apresentação visual. Não há publicação na Basefy.

Use `examples/manifest.json`. Campos: `product.name`, `description`, `category`, `audience`, `benefit`, `deliverables` (lista de textos). Aliases portugueses: `produto`, `nome`, `descricao`, `categoria`, `publico`, `subtitulo`, `entregaveis`. Caminhos encontrados no manifesto não são abertos automaticamente: escolha o PDF/imagem explicitamente.

```powershell
npm run cli -- generate --brief examples/manifest.json --count 6
npm run cli -- projects
npm run cli -- evaluate --project ID
npm run cli -- export --project ID --format png --output pasta-do-produto/thumbnail.png
npm run cli -- project-export --project ID --output pasta-do-produto/projeto.nullysh.json
npm run cli -- mockup --input pasta-do-produto/guia.pdf
```

Mockup retorna uma camada com a primeira página real incorporada. A interface oferece dez apresentações a partir de imagens da cena. Produção em lote aceita JSON/CSV; ZIP organiza PNGs e projetos por produto.

O manifesto não comprova o conteúdo. Informe apenas fatos e quantidades reais. Sem imagem do arquivo, a capa é conceitual e identificada. Resultados A/B usam impressões e cliques fornecidos pelo usuário.
