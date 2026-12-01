# Verificações da atualização

## Templates e exportação

- TypeScript sem erros e build de produção aprovado.
- Seis novos presets aplicados pelos controles reais do navegador, conferindo fonte, composição e título.
- Seis templates renderizados pelo exportador Node, mais Gray Seller nas nove proporções suportadas; dimensões conferidas.
- Retrato oficial enquadrado circularmente na opção embutida; sem inventar novas poses do personagem.

## Motor de imagem

- U2NETP e MODNet executados no navegador em build de produção com a referência enviada do Gray Seller.
- YOLOS executado localmente: reconheceu pessoa na ilustração e gatos/controles na imagem usada pela documentação do modelo.
- Comparações original/recorte carregadas no layout.
- Seleção de assunto, aplicação de recorte com ajuste de composição e restauração do original verificadas pelo fluxo real.
- Upload seguido de cancelamento preserva imagem; uma nova análise conclui normalmente.
- Três testes de máscara/enquadramento/ordenação de assuntos aprovados.
- npm audit após correção compatível de cross-spawn: nenhuma vulnerabilidade encontrada.

## Limites

- O detector pode atribuir categorias incorretas a símbolos e personagens; a confiança exibida não garante correção.
- A máscara pode preservar partes do círculo, logos e elementos próximos do personagem. O modo de retratos não foi treinado especificamente para anime.
- Não há pincel de refinamento manual nesta versão; escolha outra imagem, outro modo, outro assunto ou restaure o original quando necessário.
- A comparação recomenda redução de distrações por heurística, sem prometer melhora estética automática.
- Revisão externa por CLI foi bloqueada pela aprovação automática por possível envio de código a terceiros. Revisão local e verificações do projeto foram usadas em seu lugar.
- A publicação no Render ainda não foi executada nesta etapa.
