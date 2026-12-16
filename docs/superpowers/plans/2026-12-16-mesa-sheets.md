# Mesa: preenchimento automático de pagamentos confirmados

> Execução inline, issue DIGIF-284, worktree Orca DIGIF-284-sheets-sync, base f36238b. Hermes principal único escritor. Marlon solicitou a conexão e aprovou a ponte privada por evento, sem levar o acesso Google ao site. Não alterar oferta, pagamentos, grupo, conteúdo ou outros apps. Nenhuma cobrança/e-mail real de teste e nenhuma limpeza de disco.

## Arquitetura aprovada

Não existe credencial de serviço Google utilizável nos cofres consultados. Reutilizar a autenticação Workspace no host do agente, sem copiar refresh_token para o site. Um serviço Python privado escuta somente o IP Tailnet do agente na porta9148, rota POST /mesa-paid com bearer dedicado, alvo fixo da planilha existente e schema financeiro estrito. O transporte é protegido pelo WireGuard do Tailscale. Não haverá endpoint público ou pesquisa/polling de pagamentos.

No checkout, após a confirmação real de produto/valor/paid e liberação do lock, agendar sincronização assíncrona. Reutilizar o JSON/lock de pedidos como outbox: falha fica pendente e recebe retentativa específica; no boot, retomar pedidos pagos não sincronizados. Registry global Symbol.for evita timer duplicado por reimportação dos bundles. A ponte serializa lookup+append por ID do pedido, usa RAW e lê a linha gravada; se houve timeout após append, retry encontra o ID e não duplica. Uma instância da ponte e uma réplica do app, conforme armazenamento atual.

## Arquivos

- `integrations/mesa_sheets_relay.py`: validação de evento, conversão createdAt para Recife, HTTP privado autenticado, Google Sheets com alvo fixo, deduplicação e readback; Google auth fica no host do agente.
- `integrations/mesa-sheets-relay.service`: processo systemd com fonte em release imutável, token em arquivo0600, sem permissões de escrita no repo nem acesso do site à conta Google.
- `api/_mesa-checkout.ts`: funções privadas de agendamento/retentativa, reaproveitando load/save/lock; disparo somente após pagamento verificado, inclusive quando email falha. Não aguardar Google no caminho do cliente.
- `api/verify-payment.ts`: export nomeado interno da rotina de recuperação.
- `server.mjs`: recuperação uma vez no boot, condicionada à configuração da integração.
- `scripts/mesa-sheets.test.mjs`: producers sem confirmação não disparam; confirmação válida sincroniza; replay/concorrência, timeout/falha e recuperação de pendências; nenhum pagamento real.
- `scripts/mesa_sheets_relay_test.py`: HTTP real local com Google mockado; rejeição de auth/schema, RAW, uma linha por pedido, timeout após append, timezone e controle do alvo. Prova externa com Google real em aba técnica temporária, removida após leitura, nunca na aba de clientes.

## Alvo e contrato

Planilha1H7NplClJU5YTaCscpAehDxnLOpVoAT9Zf_nI9rd6DUY, aba “Pagamentos confirmados”, colunasA:J existentes. Payload vem do pedido salvo, não do customer de webhook. Exigir product mesa-salomao-2026, paid estritamente true, amount69800, UUIDv4 prefixado, transação e fatura válidas, nome/email válidos e createdAt com timezone. Não aceitar nome de aba ou ID de planilha vindo da requisição. ColunaE: Pagamento confirmado. Cadastro é createdAt, não quitação. Estado de email nunca vira prova de entrega.

## Verificação e publicação

- [ ] Gate Google: obter AuthorizedSession pelo helper existente e provar leitura/escrita na planilha, usando aba técnica temporária e sem dados reais de compradores.
- [ ] RED dos testes antes do código; GREEN das duas pontas e cenários de falha/duplicação. Mutar guardas de auth/paid e comprovar falha, restaurando por hash.
- [ ] Build, testes API/OG,13 Playwright e check Kundalini, sem novas dependências no package.json. Review independente de snapshot, com achados confirmados no source.
- [ ] Publicar serviço privado a partir de commit imutável; verificar saúde, auth negativa e endpoint a partir da origem real do app. Token Google nunca vai ao Coolify, apenas bearer dedicado.
- [ ] Commit/push/PR pelo GitHubApp. Ativação da conexão faz parte do pedido e aprovação da ponte; registrar autorização antes de merge/deploy. Preflight do disco; sem apagar rollbacks/volumes. Se o build não couber, preservar versão existente e informar bloqueio.
- [ ] Confirmar release/SHA, runtime com configuração, callback ativo, planilha de clientes sem linhas de teste, aba técnica removida e instruções atualizadas somente após prova. Informar diferença entre integração verificada e compra real não executada.
