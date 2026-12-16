# DIGIF-284: Open Graph da Mesa

## Entrega

- Capa JPEG1200x630,321232 bytes: `public/og-mesa-de-salomao.jpg`.
- SHA256 da capa: `863007713d08c1705c236e18b6ca5c84c55121e43bf842209c187b7f88e8c1c2`.
- Mandala aprovada reutilizada, sem geração/substituição: SHA256`e31a137bfe753a8e770b6dc882c6cc1eb2d4c47011d7b1297701eecb21134a55`.
- Renderer reprodutível: `python3 scripts/render-mesa-og.py`, Pillow e fontes oficiais Cormorant Garamond/Lato com URLs fixadas. Nenhuma dependência adicionada ao npm. Cache de fontes ignorado pelo Git.
- Visual inspecionado: título completo e legível, acento em Salomão, datas aprovadas, textos dentro de limites medidos, mandala com centro preservado à direita, bege/lilás/dourado do DESIGN.md.

## Texto aprovado

**Título:** Mesa de Salomão | 21 dias com Ariana Borges

**Descrição:** Uma jornada de 21 dias de autoconhecimento e expansão com Ariana Borges, com acompanhamento diário. De 21/12/2026 a 10/01/2027.

**Página canônica:** https://arianaborges.com/mesa-de-salomao

**Imagem após publicação:** https://arianaborges.com/og-mesa-de-salomao.jpg

## Implementação

Reutilizado padrão Vite de HTML dedicado das outras campanhas. Nova entrada `mesadesalomao.html`, rewrite exato de `/mesa-de-salomao` e Helmet correspondente. O crawler lê a metadata específica no HTML inicial, sem executar JavaScript. Home, Kundalini e retorno financeiro mantêm seus arquivos anteriores. Header noindex/nofollow somente na configuração de prévia. Convite WhatsApp, preço novo ou dados de comprador não entram na arte nem nos metadados.

## Evidência executada

- RED real na base: teste HTTP com user-agent facebookexternalhit recebeu título genérico do Instituto em vez do título da Mesa.
- GREEN: servidorNode real devolveu title, description, canonical, OpenGraph e Twitter corretos para rota exata, barra final e query de campanha. MIMEJPEG e bytes do asset iguais ao arquivo versionado. HTML de home/Kundalini/retorno comparado byte a byte e preservado.
-13 Playwright passaram em quatro viewports e fluxos existentes. Expectativa antiga do título foi atualizada para o novo título aprovado; também verificado og:image no DOM.
- Suíte composta da API de pagamento passou, com19 pedidos de fixture e fetch simulado; nenhum e-mail, pedido ou pagamento real.
- Build TypeScript/Vite/API passou, emitindo `dist/mesadesalomao.html` e copiando o asset. Check Kundalini e diff-check com preservação de CRLF passaram. Sem script de lint/format no manifest. Avisos Browserslist/chunk grande são anteriores.
- Prova do teste de noindex: remover temporariamente o header de prévia fez o teste falhar (null contra noindex,nofollow). Restaurado e GREEN, com hash de server.mjs idêntico: `58aecb4892212d3fc9737098fcdb82ebdb3bd0c966493ac8d5d665cc29b38f05`.

## Review independente

Hermes one-shot, override Nous/deepseek, somente leitura, snapshot de fontes entregue no prompt. Parecer sem achados críticos nos eixos spec e segurança/padrões; examinou rota/barra/query, metadados, imagem, noindex e consentimento. Observações não verificáveis pelo revisor (entradaVite/asset no dist) foram verificadas pelo build e teste HTTP. A hipótese de fallback para index se faltar HTML dedicado foi refutada por leitura: o rewrite exato lança erro que chega ao catch500; o teste falha tanto por status quanto por conteúdo.

Tags genéricas não gerenciadas do index na navegação interna são comportamento anterior da SPA, não regressão introduzida aqui. O carregamento direto do HTML dedicado tem tags data-rh; a aceitação para crawlers foi verificada no HTML cru, sem afirmar teste real no WhatsApp/Facebook.

## Estado da publicação

Design e implementação aprovados. Arte e código preparados para commit/PR, sem merge ou deploy. O link de produção só mostrará esta nova capa após publicação autorizada e eventual atualização de cache das plataformas. Nenhuma limpeza de disco ou alteração de infraestrutura feita nesta tarefa.
