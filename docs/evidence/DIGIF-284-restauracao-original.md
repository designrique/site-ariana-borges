# DIGIF-284: restauração original, prévia não publicada

## Checkout próprio implementado, ainda sem cobrança ativa

A autorização de Henrique para integrar pagamento prevalece sobre os bloqueios anteriores desta evidência. CTAs agora abrem formulário; a API cria pedidos identificados e confirma a Mesa sem usar a classificação por valor do Clube. A prévia usa Node na porta4186 e bloqueia cobranças por flag. Doze testes de interface, suíte de API simulada e build passaram; apenas consulta negativa de status foi feita na InfinitePay real. Revisão independente realizada, com achados e correções em DIGIF-284-review.md. Volume persistente e publicação/ativação ainda pendentes. Contrato, saídas, hashes e operação em [DIGIF-284-checkout.md](DIGIF-284-checkout.md).

## Lista de benefícios ampliada

Itens de Experience agora20/24px semibold em cinza escuro, com check28px dourado. RED390 mediu16px; GREEN4/4 viewports, build e diff-check passaram. Navegador público confirmou24px/600, cor rgb44 44 44, sem overflow e inspeção visual confirmou legibilidade. Textos e demais seções preservados; sem produção.

## Ajustes de texto em Authority

Removida a comparação com Elaine Ourives e Max Tovar; a frase segue com Ariana conduz movimentos... Substituído Minha promessa por Minha proposta na citação. RED confirmou ambas as presenças indesejadas; GREEN4/4 viewports, build e diff-check passaram. Prévia pública: Elaine/Max Tovar/Minha promessa ausentes e nova redação presente, com inspeção visual da seção. Demais textos, imagens e pagamentos preservados; sem produção.

## Cabeçalho do investimento ampliado

Pedido de Marlon aplicado a título e linha do período: 48/60px bold e 20/24px semibold, respectivamente, com contraste escuro e fundo lilás suave no período. RED390 mediu36px contra48px; GREEN4/4 viewports, build e diff-check passaram. Navegador público confirmou60px/700 e24px/600, sem overflow; inspeção visual após animação/ajuste abaixo do header. Revisão manual do diff de classes; revisão independente permanece pendente. Texto, valor e pagamentos preservados.

## Destaque do indicador de duração

Pedido de Marlon aplicado apenas no badge 21 Dias Totais: número72px mobile/96px desktop em peso700, rótulo16/18px em peso700, contraste escuro, fundo branco e borda dourada com tokens existentes. RED390 mediu48px (falha esperada); GREEN4/4 viewports, build e diff-check passaram. Navegador público mediu96px/700, rótulo18px, sem overflow e inspeção visual confirmou o destaque. Revisão manual do diff; sem revisão independente nova. Demais textos, pagamentos e produção intactos.

## Remoção da thumbnail e auditoria de pagamento

Removido o bloco inteiro de vídeo fictício de Experience (imagem Picsum, play e decoração), preservando texto/lista. RED390 encontrou uma Preview Aula; GREEN4/4 confirma zero imagens Picsum, conteúdo preservado, imagens oficiais e oferta anteriores. Build/diff-check passaram. Prévia externa: zero imagens genéricas, seção validada visualmente após ScrollReveal. Revisão manual do diff; revisão independente segue pendente.

Pagamento revisado, não ativado: os botões atuais em Hero/Pricing não possuem href/handler. `Portal5_5/checkout.ts` é outra oferta (gravação avulsa130), não corresponde à jornada698. Histórico `3ffd83c:netlify/functions/create-checkout.ts` criava checkout555 com redirect/webhook do Netlify antigo; `c7b52ff` apontava Greenn, não InfinitePay. Nenhum URL atual698 foi informado no histórico de mensagens do usuário desta sessão nem localizado nas fontes consultadas. Não reutilizar destinos antigos, não chamar a API para gerar cobrança e não mudar webhooks. Pendente: URL oficial InfinitePay da oferta atual para validar produto/valor antes de conectar os botões.

## Foto de Ariana solicitada por Henrique

A seção Quem guia sua Jornada agora reutiliza `/perfil-ariana-borges.webp`, o mesmo asset de `AboutIntro` na home principal. Sem cópia nova ou alteração de layout. SHA-256 local e do arquivo obtido em https://arianaborges.com/perfil-ariana-borges.webp coincidem: `2cc56b1bc4c63d1b1b3faad6809bb46e64d79e0d3478b75759241c40559232b2`. RED em 390px recebeu o placeholder picsum em vez do perfil; GREEN passou em 320/390/768/1440, incluindo src e naturalWidth=1280. Build e diff-check passaram. Prévia externa confirmou 1280x853 e inspeção visual da seção. Revisão manual do diff de uma linha; revisão independente permanece pendente. Produção/checkout não alterados.

## Imagem aprovada por Marlon e prévia navegável

- Pedido: substituir a igreja no fundo do Hero pelo JPEG enviado; manter layout, contraste/overlay e demais seções. Asset local `public/mesa-de-salomao-mandala.jpeg`, 1024x1024, cópia sem recompressão. SHA-256 idêntico ao anexo: `e31a137bfe753a8e770b6dc882c6cc1eb2d4c47011d7b1297701eecb21134a55`.
- RED em 390px: nova imagem ausente. GREEN: 4/4 Playwright (320, 390, 768, 1440), verificando src local e decodificação naturalWidth=1024, além dos aceites anteriores. `npm run build` passou; `git diff --check` passou após remover espaços finais nas linhas alteradas. Não há scripts de lint/format no manifest. Revisão manual do diff: somente asset/src/alt/asserts e evidências; revisão independente continua pendente conforme relato histórico.
- Prévia externa: https://previa-mesa.arianaborges.com/mesa-de-salomao . Navegador confirmou a imagem servida no mesmo domínio e dimensões 1024x1024; inspeção visual confirmou substituição da igreja e manutenção da leitura. Nenhum merge ou publicação em produção.
- Lifecycle da prévia: Vite `proc_4ee7aa91073d` porta loopback 4185; túnel nomeado `491ce312-8540-4615-a6c6-c95a86bfb017`, processo `proc_a968ad6a26c3`. Ambos persistentes durante revisão. Credencial fora do repositório, não registrada aqui. Outros placeholders de fotos e prévia de aula continuam pendentes; checkout permanece desativado.

## Atualização de oferta (prevalece sobre o relato inicial)

Marlon informou R$698,00 e21/12/2026 a10/01/2027. Calendário inclusivo=21dias. Hero, Cycles, Pricing e título agora refletem esses dados. Plano individual333/555, economia111,33dias e datas antigas foram retirados da interface. As fases preservam nomes e objetivos sem inventar distribuição de dias. Depoimentos de exemplo não são mais renderizados; original arquivado sem adulterar citação. Benefícios de preço sem confirmação também foram retirados do card. O aviso agora deixa claro que preço/período foram atualizados e que imagens/conteúdo complementar/checkout ainda são provisórios.

RED: expectativa R$698,00 falhou (zero ocorrências). GREEN: quatro testes de viewport passaram, incluindo ausência de todos os preços/prazos antigos, data ISO e noindex. Build saída0 e diff--check0. Revisão manual do diff e imagem mobile: card único cabe sem overflow, datas e valor corretos. Codex não foi reexecutado, dado bloqueio401 já comprovado. PR7 segue draft, sem publicação ou checkout.

Os hashes em mesa-original-source.json descrevem a recuperação inicial ebb417e, não os arquivos adaptados acima. Hero/Cycles/Pricing deixaram intencionalmente de ser byte-idênticos após este pedido.

## Relato da recuperação inicial (histórico)

- Fonte: `ebb417e` do mesmo repositório, solicitado explicitamente após rejeição da versão Mailchimp. Base desta revisão: `53c5beab42078d2e8fc288fbbd874ec17b25fd6a`.
- Worktree Orca: `/home/orca/orca/workspaces/ariana-borges/DIGIF-284-restaurar-original`. Branch: `designrique/DIGIF-284-restaurar-original`. Escritor único: Hermes principal; PM anterior terminou com erro de credencial.
- Sete componentes e tipos foram recuperados sem alterar os bytes. `git hash-object` de Hero, Authority, Cycles, Experience, Pricing, Testimonials e ScrollReveal bate com `git rev-parse ebb417e:components/<nome>.tsx`. Hashes SHA-256 em `mesa-original-source.json`.
- Alteração de integração declarada: nav/footer/widget são os do site atual, não duplicados. O shell usa os tokens atuais (lilás atual difere do hexadecimal antigo). Aviso explícito de prévia e meta `noindex, nofollow`; não removidos para simular produção.
- RED: teste em 390px falhou pelo título original ausente na versão Mailchimp. GREEN: `CHROME=/opt/google/chrome/chrome npx playwright test -c playwright.mesa.config.ts`, quatro larguras (320, 390, 768, 1440), navegação, fonte histórica, planos, reload, overflow e ausência de checkout. Quatro passaram. Nenhuma API, formulário, pagamento ou lead real disparado; rede externa bloqueada.
- `npm run build`: saída 0, `tsc && vite build && node scripts/build-api.mjs`. Avisos não bloqueantes: Browserslist antigo e bundle >500kB. Repo não define lint/format no package.json. `git diff --check`: saída 0.
- Screenshots em `mesa-original-<largura>.png`. ScrollReveal histórico precisa ser acionado por rolagem antes de captura integral; os testes agora fazem isso explicitamente.

## Bloqueios para publicação

1. Preços R$333,00 e R$555,00, benefícios, duração de 33 dias e datas antigas (11 de dezembro, 01 de janeiro) não receberam confirmação comercial atual da Ariana. Não interpretar um sim à restauração como aprovação destes dados.
2. Fonte inicial é um protótipo: fotos são `picsum.photos`, depoimentos têm nomes e fotos genéricos, preview da aula não possui vídeo funcional. Devem ser validados/substituídos antes de publicação. Rede externa bloqueada nos testes, então fotos não estão comprovadas pelas capturas.
3. Diferente da resposta anterior, `ebb417e` NÃO contém CheckoutModal/CheckoutContext: `git show ebb417e:components/CheckoutModal.tsx` falha. Botões originais não têm handlers. Gemini antigo não foi reativado; não foi inventado checkout para completar artificialmente a entrega.
4. Revisão externa Codex foi tentada em modo somente leitura e falhou antes do review com `401 invalid_refresh_token`; login status havia informado ChatGPT, o que não provou capacidade. Fallback manual do coordenador: conferir hashes, imports, ausência de checkout/AI antigo, diferença intencional de shell, aviso histórico e rede bloqueada. Não declarar review independente aprovado. A branch deve permanecer draft.
5. Esta branch é exclusivamente de revisão. Nenhum merge/deploy/substituição da página pública foi feito nesta restauração. O anúncio anterior de conclusão não deve ser reutilizado como evidência.
