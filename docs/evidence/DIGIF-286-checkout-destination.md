# DIGIF-286: verificação da correção

Base: `6f105677435901de2ef909e87aa8a6eb5935a873`.
Worktree Orca: `/home/orca/orca/workspaces/ariana-borges/mesa-checkout-destination`.

## Diagnóstico real autorizado
Uma chamada POST `/links` respondeu HTTP200 com campo `url`, protocolo HTTPS, host `checkout.infinitepay.io`, pathname `/institutoarianaborges`, query `lenc`. A regra antiga exigia pathname iniciado em `/institutoarianaborges/` e rejeitava esse retorno. Nenhum pagamento ou e-mail foi efetuado. URL real e dados pessoais não fazem parte deste documento.

## RED
- `node --test scripts/mesa-checkout-destination.test.mjs`: 502 em vez de 200, erro `Destino de checkout inválido.`.
- Playwright filtrado `synthetic-token`: formulário permaneceu na landing em vez de navegar ao checkout simulado.

## GREEN
- `node scripts/build-api.mjs && node --test scripts/mesa-checkout*.test.mjs scripts/mesa-sheets*.test.mjs`: 3 testes, 3 passaram.
- `CHROME=/opt/google/chrome/chrome npx playwright test -c playwright.mesa.config.ts`: 14 testes, 14 passaram, incluindo URLs antiga/criptografada e rejeição de porta não autorizada.
- `npm run build`: tsc, Vite e bundles API concluídos com exit0.
- `git diff --check`: exit0.
- Mutação em memória do helper: retirar somente a verificação de hostname admite host hostil; guarda original rejeita. Fonte original não alterada pela mutação.

Fixtures financeiras, e-mail e Sheets interceptadas, sem rede de pagamento real durante os testes. Não há scripts lint/format no package.json. Warnings do build: Browserslist antigo e chunk acima de 500kB; nenhuma nova dependência.

## Publicação
Correção local, não publicada. Push, PR, merge e deploy aguardam autorização. O site público continua com a versão anterior até publicação e verificação próprias.
