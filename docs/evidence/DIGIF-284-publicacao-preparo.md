# DIGIF-284: preparo da publicação autorizada

Henrique autorizou o deploy do PR7. Mesmo worktree Orca e escritor único. Alteração de publicação limitada a esconder aviso/noindex nos três hostnames de produção e usar o remetente do Instituto já ativo na Brevo.

## Verificação

- RED: domínio de produção ainda exibia aviso de prévia. GREEN: teste navega em host de produção interceptado e servido localmente, sem acessar produção; aviso ausente, título sem prévia, robots index/follow. Nos quatro tamanhos de prévia, aviso/noindex continuam presentes.
- RED: e-mail usava contato@arianaborges.com, não cadastrado na conta. Consulta real somente leitura à Brevo: credencial HTTP200, nao-responda@arianaborges.com ativo, domínio arianaborges.com verificado e autenticado. GREEN: payload simulado usa esse remetente e destinatário salvo no pedido. Nenhum e-mail enviado.
- 13 Playwright passaram; build passou; suíte Node da Mesa passou; check de preço/virada de Kundalini passou; diff-check com preservação de CRLF passou. Avisos Browserslist/chunk grande são anteriores.

## Infra preparada e lida de volta

App Coolify iysccwxkayaubrcb9v5u8bzw, fonte designrique/site-ariana-borges.git:main, Dockerfile do repo, porta8080. Produção anterior healthy em53c5beab. Vercel não é o destino de produção; dois contextos de preview Vercel falham por conta bloqueada, não são teste/build do Coolify.

API Coolify acessível pelo Tailscale em100.73.137.105:8000, evitando enviar credencial Brevo pela conexão pública HTTP. Volume persistente iysccwxkayaubrcb9v5u8bzw-mesa-orders, UUIDmsq7kwsop6thg1byva0y59ca, montagem /data/mesa-orders. Envs da Mesa e Brevo gravadas somente para runtime e conferidas por igualdade sem imprimir o segredo. Origem https://arianaborges.com; flag inicialmente0 até verificar callbacks/volume no artefato publicado.

## Sequência restante deste release

Merge do PR pelo GitHubApp com SHA esperado e autorização do dono registrada; nenhum review humano fabricado nem --admin. Publicar main pelo Coolify, exigir finished/SHA correto, verificar página e novo callback, verificar runtime/volume pelo canal de task temporária, remover task após resultado. Só então configurar flag1 e aplicar rollout, revalidando sem gerar checkout/pagamento real. Resultado e SHA do deploy serão registrados na issue/PR com readback.

Backups do volume e conciliação manual de locks/estado de e-mail seguem os cuidados do procedimento de checkout. A criação do volume não é prova de backup configurado. Não foi feita validação financeira real.
