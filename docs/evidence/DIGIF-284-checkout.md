# DIGIF-284: integração de pagamento da jornada Mesa de Salomão

## Entrega e limites

Implementação em `/home/orca/orca/workspaces/ariana-borges/DIGIF-284-restaurar-original`, branch `designrique/DIGIF-284-restaurar-original`, base `9ca491d`. O pedido de Henrique autorizou a integração. Não houve merge, deploy em produção, criação de link real, pagamento, envio real de e-mail ou Purchase real.

A prévia usa o servidor Node real, não um mock de API, com `MESA_CHECKOUT_ENABLED=0` e `MESA_PREVIEW_ONLY=1`. O formulário abre, mas a criação financeira retorna 503. Os testes de sucesso do provedor são explicitamente fixtures com `fetch` interceptado, não transações InfinitePay.

## Comportamento implementado

- POST `/api/create-checkout`, `product=mesa-salomao-2026`: cliente informa somente nome/e-mail. Servidor fixa produto, quantidade1, preço69800, handle e callbacks. Campos `items`, `webhookUrl` e `redirectUrl` do cliente não mudam a oferta da Mesa.
- Pedido UUID com prefixo explícito e arquivo JSON privado. O valor não decide qual produto entregar. Slug da fatura fica vinculado ao pedido antes de devolver a URL.
- POST `/api/verify-payment` identifica produto/prefixo; POST `/api/mesa-webhook` confirma o aviso consultando `/payment_check`. O webhook compartilhado também encaminha pedidos prefixados à Mesa antes do classificador antigo.
- Exige pedido existente, produto/valor esperados, mesmo slug, transação compatível e upstream `success===true`, `paid===true`, `amount===69800`. Não compara `paid_amount` ao preço original porque taxas podem elevar o total.
- E-mail específico via Brevo usa cliente salvo, não o customer arbitrário do webhook. Nunca envia grupo ou conteúdo do Clube/Portal. Na ausência de grupo aprovado, o contato é o WhatsApp oficial do Instituto.
- Lock de filesystem serializa confirmação. Marcador persistido evita reenvio em replay; estado `sending` após crash ou `uncertain` após timeout de e-mail exige conciliação manual. Não há promessa de exactly-once na API do e-mail.
- Teto global de20 criações/minuto/processo, mantido em `globalThis` para sobreviver ao hot-import por query string de `server.mjs`. Para mais tráfego, usar limite por cliente na borda e rever esse teto.
- Os três CTAs reutilizam formulário com dialog nativo, labels, validação, Escape, estado ocupado e erros. Dialog é renderizado por portal no body para não herdar transformações das seções animadas. Rota `/mesa-de-salomao/obrigado` não confirma sem parâmetros e consulta o servidor antes de declarar pagamento.
- Fluxos legados não mudam de provedor/callback. Melhorado retorno400 para JSON inválido em create/verify. Na prévia, APIs alheias e criação/consulta legadas ficam bloqueadas.

## Evidência executada

1. RED da API: endereço antigo encontrado em vez do novo endpoint. RED da UI: formulário inexistente. RED de JSON inválido:500 contra400. RED do teto de criação: sem429.
2. `CHROME=/opt/google/chrome/chrome npx playwright test -c playwright.mesa.config.ts`: **12 passaram**. Quatro larguras320/390/768/1440, fontes anteriores, dialog e limites de viewport, três CTAs, erro/retry, retorno pendente/pago/erro/produto incorreto, retorno sem parâmetros e navegação até checkout simulado com charsetUTF-8.
3. `npm run build`: saída0 (`tsc`, Vite, bundle dos handlers). Apenas avisos preexistentes Browserslist e chunk grande.
4. `node --test scripts/mesa-checkout.test.mjs`: **1 suíte composta aprovada**. Preço/callbacks fixos apesar de adulteração, persistência, status falso, `success:false`, valor errado, slug errado, pedido desconhecido/inválido, transação ausente, recebimento duplicado/concorrente, timeout de e-mail sem reenvio, falha upstream, URL não permitida, JSON inválido, flag desligada, teto429 persistindo após reimport e rota legada preservada. Todos os provedores são simulados e não há rede externa nessa suíte.
5. Prova de guarda: remover temporariamente a comparação de `checked.amount` faz o caso de valor errado falhar (esperava400, recebeu200). Restaurado o conteúdo original e suíte novamente verde.
6. `node src/pages/KundaliniNatal/checkout.check.ts`: OK, preços e virada de lote existentes preservados.
7. `git -c core.whitespace=blank-at-eol,blank-at-eof,space-before-tab,cr-at-eol diff --check`: saída0. O `diff --check` sem essa opção acusa apenasCRLF nas linhas acrescentadas a arquivos que já usamCRLF (`App.tsx`, webhook). Não normalizado o arquivo inteiro só para ocultar o aviso. Não há scripts de lint/format no manifest.
8. Consulta **real**, somente de status, à API atual `/payment_check` com identificadores sintéticos inexistentes: HTTP200, `{"success":false}`. Isso comprova conectividade da consulta, não criação de link ou pagamento real. Não foi feita chamada real de `/links`, pois não há sandbox e os callbacks de produção da revisão ainda não foram publicados.
9. HTTP no servidor real local: retorno próprio200; criação desligada503; tentativa de usar criação legada na prévia403; API alheia503. Prévia externa abre formulário e retorna `Checkout da Mesa ainda não habilitado.` sem sair da página.
10. Chrome/Playwright no servidorNode real e no hostname público mediu modal desktop centralizado (x384,y211.5,512x477 em1280x900), screenshots `mesa-checkout-desktop.png` e `mesa-checkout-public-desktop.png`; mobile em `mesa-checkout-390.png`. Na captura pública foram bloqueados analytics e chamadas /api; somente abertura/leitura do formulário.

## Review

As tentativas iniciais Codex/Anthropic falharam antes de produzir review. Na rodada autorizada de revisão/commit/push, duas sessões independentes Hermes one-shot produziram pareceres Padrões e Spec; achados confirmados foram corrigidos com regressões RED/GREEN. Riscos operacionais e falsos positivos foram separados por leitura e execução. Detalhes e resultados em [DIGIF-284-review.md](DIGIF-284-review.md). A branch permanece draft/in_review, sem aprovação para publicação ou ativação financeira.

Hashes dos módulos finais exercitados:

- `api/_mesa-checkout.ts`: `5a1aefdd52cf46d1aa274577a9dd6025c73f2b9d5715b44e8fb06e7ad9e26962`.
- `src/pages/MesaOriginal/components/CheckoutButton.tsx`: `58852999e0ed1c167143e4e1349bafa840c6f22ea5d503a74259b58eeded9af7`.
- `src/pages/MesaOriginal/ThankYou.tsx`: `bb506b0ac642e308f12bd7c13faf2519b09f5f9f25d7acd679faf2b6720ed172`.

## Prévia e operação

Túnel nomeado `491ce312-8540-4615-a6c6-c95a86bfb017`, configuração versão2: `previa-mesa.arianaborges.com` agora aponta para `http://127.0.0.1:4186`, Host `localhost:4186`, preservando o restante da configuração. Readback da configuração confirmou o alvo. Processo Node persistente `proc_c45c99ad1c75`; túnel existente `proc_a968ad6a26c3`. O Vite anterior em4185 pode ser usado como rollback estático, mas não possui estes handlers.

## Antes de habilitar cobrança real

1. Revisão independente e autorização para merge/deploy. Não tratar a prévia como cobrança ativa.
2. No aplicativo Coolify, montar volume persistente privado em `/data/mesa-orders`, com backup e permissão de escrita do processo. O Dockerfile atual roda Node20; o código compilado usa somente APIs compatíveis. Não usar diretório público ou efêmero do container. Manter um único processo/replica enquanto se usa esse armazenamento local.
3. Definir `MESA_ORDERS_DIR=/data/mesa-orders`, `MESA_PUBLIC_ORIGIN=https://arianaborges.com`, `MESA_CHECKOUT_ENABLED=0`; não definir `MESA_PREVIEW_ONLY` em produção. Manter BREVO_API_KEY existente somente no servidor. Nenhuma API Key nova é necessária para `/links` sem options, conforme documentação.
4. Publicar e verificar rota de retorno e novo webhook no domínio estável. Não apontar cobranças reais a túneis de revisão.
5. Somente então habilitar `MESA_CHECKOUT_ENABLED=1`, conferir limite/rate na borda e criar um checkout real não pago com autorização. Validar merchant, produto, valor e URLs reais. Um teste financeiro completo continua dependendo de pagamento real explicitamente autorizado.
6. Não remover registros de pedidos enquanto links puderem ser pagos: a API informa que links sem options de expiração não expiram e não podem ser cancelados. Backups e política de retenção devem considerar isso e os dados pessoais guardados.
7. Se houver lock abandonado, só removê-lo após confirmar que não há worker usando o pedido. Conferir envio no Brevo antes de reprocessar estados `sending`/`uncertain`; não limpar marcadores em massa.

Fonte oficial: https://www.infinitepay.io/checkout-documentacao
