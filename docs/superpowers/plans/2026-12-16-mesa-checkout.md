# DIGIF-284: checkout da jornada Mesa de Salomão

## Escopo aprovado

Henrique autorizou implementar criação por API, identificação da Mesa e confirmação próprias. Base: 9ca491d; worktree Orca DIGIF-284-restaurar-original; Hermes principal é único escritor. Não fazer merge, deploy, pagamento, Meta Purchase ou e-mail real de teste.

## Contrato

- Reutilizar POST /api/create-checkout com product=mesa-salomao-2026; servidor fixa handle institutoarianaborges, produto e preço 69800. Não aceitar preço, callback ou pedido arbitrários para essa oferta.
- Novos pedidos UUID prefixados mesa-salomao-2026-, persistidos em diretório absoluto MESA_ORDERS_DIR, fora de dist e versionamento. Volume persistente obrigatório antes de ativação em produção.
- API atual InfinitePay /links e /payment_check. Novos callbacks: /mesa-de-salomao/obrigado e /api/mesa-webhook no MESA_PUBLIC_ORIGIN fixado pelo operador, nunca pelo cliente. Fluxos legados preservados.
- Webhook não tem assinatura: consultar payment_check, vincular pedido salvo e invoice_slug, exigir success=true, paid=true e amount=69800. Nunca confiar em status/paid/customer do aviso. paid_amount pode incluir taxas.
- Confirmação específica sem link de grupo não aprovado. E-mail, se Brevo estiver configurado, usa cliente salvo no pedido. Serialização por lock de filesystem, marcador persistido de notificação para evitar duplicações. Não prometer exactly-once; crash durante envio exige conciliação manual.
- Checkout desativado por padrão (MESA_CHECKOUT_ENABLED), inclusive na prévia. Produção depende de volume, origem HTTPS estável e aprovação de publicação. Não criar link real com callback que não está publicado.

## Arquivos e sequência

1. Teste Node dos handlers com fetch interceptado, demonstrar RED de produto/valor no código antigo.
2. api/_mesa-checkout.ts: persistência, payload, verificação e e-mail específicos. api/mesa-webhook.ts: adaptador HTTP. Ramificações isoladas em create-checkout, verify-payment e webhook compartilhado.
3. Componente de botão/formulário nativo reutilizado nos três CTAs; confirmação com rota própria e estados sem sucesso fictício. Saiba mais navega até investimento.
4. Testes Node e Playwright, build, review, regressão das ofertas existentes. Capturar cenário sem parâmetros, não pago, erro, valor/slug/pedido incorretos, sucesso, replay, concorrência e falha do provedor.
5. Prévia atualizada sem ativar cobranças. Entrega em branch/PR7, não produção.

## Verificação

- node scripts/build-api.mjs && node --test scripts/mesa-checkout.test.mjs
- CHROME=/opt/google/chrome/chrome npx playwright test -c playwright.mesa.config.ts
- npm run build; git diff --check
- Prova de guarda: retirar comparação de amount temporariamente, observar teste rejeitar mutação e restaurar bytes.
- Codex read-only probe falhou com 401 invalid_refresh_token: revisão alternativa ou fallback manual explicitamente declarado, nunca afirmar review independente inexistente.

## Gate externo

Documentação oficial consultada: https://www.infinitepay.io/checkout-documentacao . Não há sandbox; criar link é operação real e links sem API Key não expiram. Nesta entrega não haverá pagamento real. Provar HTTP com o servidor real local e provedores mockados, deixando explícita a distinção; eventual teste externo só após callbacks estáveis publicados. Não usar dados plausíveis como resposta real da InfinitePay.
