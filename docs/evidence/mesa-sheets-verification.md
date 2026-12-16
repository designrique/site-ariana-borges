# DIGIF-284: ponte privada de pagamentos para Sheets

## Contrato

- Só o evento de pedido salvo, `mesa-salomao-2026`, `paid === true`, valor69800, após `/payment_check` verificado.
- OAuth Google permanece no host da ponte. O site recebe apenas bearer dedicado, em env runtime privada. Endpoint limitado ao Tailnet.
- Destino fixo: planilha `1H7NplClJU5YTaCscpAehDxnLOpVoAT9Zf_nI9rd6DUY`, aba `Pagamentos confirmados`. Payload não escolhe destino.
- Dedup por ID de pedido, não email. Lookup e append serializados. RAW impede fórmula. Readback confirma append; retry reconcilia timeout por ID.
- Pedido pago é a outbox durável. Retry30s por evento pendente; startup recupera pagos não sincronizados. Rede fora do lock de pagamento. Uma réplica/processo enquanto o ledger for arquivo.
- Data da coluna C é cadastro, não quitação. Email enviado ao provedor não significa entregue. Mudanças posteriores no status de email não reescrevem linha já sincronizada.

## Verificação executada

- `npm run build`: passou, tsc + Vite + handlers Node20; avisos antigos de Browserslist e chunk grande.
- `node --test scripts/mesa-checkout.test.mjs scripts/mesa-sheets.test.mjs`: passou, inclui pendente/valor errado/forja, replay, timeout e recuperação, falha Brevo e verificação concorrente com Sheets lento.
- `python3 scripts/mesa_sheets_relay_test.py`: passou, autenticação, paid estritamente booleano, valor/produto/identidade, RAW, dedup, timeout após append e timezone.
- Mutação das guardas bearer e paid: cada teste falhou no assert correspondente; fonte restaurada com SHA256 igual e suíte novamente verde.
- `scripts/mesa_sheets_google_probe.py`: gravação real via mesma classe HTTP/AuthorizedSession numa aba técnica temporária; RAW literal e replay comprovados; aba removida e ausência verificada; aba de clientes inalterada. Nenhum pagamento, email ou pedido financeiro real criado.
- `node --test scripts/mesa-og.test.mjs`: passou.
- `CHROME=/opt/google/chrome/chrome npx playwright test -c playwright.mesa.config.ts`: 13passed. Screenshots regenerados restaurados, sem delta visual.
- `systemd-analyze verify integrations/ariana-mesa-sheets.service`: exit0; avisos externos de env no gateway preexistente, sem editar esse serviço.
- Não há comandos lint/format no package.json. `git diff --check` é o gate de whitespace.

## Revisão independente

Delegação Anthropic sem credencial; CLI Nous expirou e CLI ZAI terminou por SIGTERM. Revisões independentes readonly por OpenRouter DeepSeekV3.2 e ClaudeSonnet4.5 realizadas sobre snapshot de fontes com hashes. Os achados críticos/altos reportados não se sustentaram na leitura: o catch agenda retry inclusive JSON inválido; persistência no catch exige lock; notify é aguardado antes de finally; startup inclui pending; relay serializa lookup+append e deduplica retry; UUIDv4 não é sequencial. Alegação de duplicação por email conflita com requisito dedup por pedido. Import com cache-bust em server.mjs é preexistente e não alterado neste escopo. Retry ilimitado por evento é deliberado para não abandonar compradores durante indisponibilidade, com um timer por ID, sem crescimento por tentativa. Nenhum achado bloqueante confirmado. Repowise consultado para paths relativos e repo absoluto, mas índice não encontrou estes arquivos novos; revisão complementada pelos fontes/callers reais.

## Publicação com disco restrito

Produção medida via task nativa do app: base f36238b, Node20.20.2, 98% de uso,2225112KiB disponíveis. Não remover imagens, volumes ou rollback. `Dockerfile.mesa-sheets` é receita de UMA publicação: herda a imagem real do app e copia somente quatro handlers gerados e server.mjs. Sem alteração em dependências, frontend, assets ou volume. Bundles em `integrations/mesa-sheets-runtime` devem ser idênticos ao `node scripts/build-api.mjs` do commit. Restaurar Coolify para `/Dockerfile` após rollout, sem disparar outro build.

Ponte: fonte em `/opt/ariana-mesa-sheets/releases/<sha>/mesa_sheets_relay.py`, link `current`, unit versionada, segredo dedicado em `/root/.secrets/ariana-mesa-sheets.env`0600. Verificar health, unit, fonte, token runtime por igualdade sem logar segredo, conectividade do container e rejeição de chamada sem bearer. Só então atualizar aba Instruções e declarar ativo. Não confundir esses smokes com compra real ponta a ponta.
