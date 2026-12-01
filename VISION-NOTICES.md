# Motor de composição Nullysh

O recorte U²-Net-small (U2NETP) é processado no navegador com ONNX Runtime Web. Modelo de Xuebin Qin e colaboradores, Apache-2.0; arquivo distribuído pelo projeto rembg (MIT). Download fixo e SHA-256 verificados por `scripts/prepare-vision.mjs`.

- Origem: https://github.com/xuebinqin/U-2-Net
- Licença: https://github.com/xuebinqin/U-2-Net/blob/master/LICENSE
- Distribuição: https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx
- SHA-256: `309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8`

A identificação de categorias usa YOLOS-tiny (hustvl), convertido por Xenova para Transformers.js, Apache-2.0. O build prepara a revisão fixa `4c9a10a995f309a4183e74e0f5e9963418e7462d`, com pesos SHA-256 `82b5c1de8aaaffd763c67d67b09b742a1c53628acfee3077af3fa59233e86b6b`. O app serve todos os modelos localmente; inferência remota e downloads de modelos externos durante a edição estão desabilitados. Nenhuma imagem é enviada para inferência remota.

O modo de retratos usa MODNet, Apache-2.0, revisão fixa `fa2fa546052fba4c08921230a26cc69a333fca12`, pesos SHA-256 `07c308cf0fc7e6e8b2065a12ed7fc07e1de8febb7dc7839d7b7f15dd66584df9`. Fonte: https://huggingface.co/Xenova/modnet e https://github.com/ZHKKKe/MODNet. Foi treinado para retratos; não se deve garantir desempenho equivalente em anime.

- https://huggingface.co/Xenova/yolos-tiny
- https://huggingface.co/hustvl/yolos-tiny
- Os modelos foram convertidos para ONNX por Xenova. O app executa a inferência diretamente com ONNX Runtime Web, sem depender de Transformers.js em runtime.
- ONNX Runtime: MIT, https://github.com/microsoft/onnxruntime

A heurística de composição considera ocupação da máscara e variação de pixels no fundo. Ela sugere comparar o original e o recorte; não mede qualidade estética profissional e não garante que o recorte melhore a imagem. Objetos ilustrados/anime podem não ser reconhecidos semanticamente. Nesse caso o app indica apenas a área principal da máscara.

O usuário escolhe qual resultado aplicar. A imagem original é preservada na configuração; exportações usam o resultado escolhido. A análise é cancelada se a fonte mudar, a seção desmontar ou o usuário cancelar. Processamento limitado a 1600 px no lado maior; a tela informa este limite. O recorte é aparado à área principal com margem de segurança.
