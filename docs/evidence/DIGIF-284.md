# DIGIF-284

Fonte do conteúdo: https://mailchi.mp/ca5c3cd73c6f/sente-que-a-sua-vida-foi-amarrada
Imagem da campanha: https://mcusercontent.com/d11c94365a97ecdbe301d6c6a/images/4c81824d-4fe3-d38f-d688-d6222f90af07.png

## Execução local

- Host `vmi3643992`, worktree `/home/orca/orca/workspaces/ariana-borges/DIGIF-284-mesa-de-salomao`, branch `designrique/DIGIF-284-mesa-de-salomao`, base `c1e0dd3fd689472acebf32c011595de49d989902` ancestral confirmada.
- `npm ci`: saída 0. `npx playwright install chromium`: saída 0. Também foi usado Chrome instalado com `CHROME=/opt/google/chrome/chrome`; a configuração aceita `CHROME` ou o navegador instalado pelo Playwright.
- RED: `CHROME=/opt/google/chrome/chrome npx playwright test -c playwright.mesa.config.ts --grep '320px'`: saída 1, link da home ausente antes da implementação. Log em `/home/orca/digif284-evidence/red.log`.
- GREEN: `CHROME=/opt/google/chrome/chrome npx playwright test -c playwright.mesa.config.ts`: saída 0, quatro larguras. Requisições externas, APIs e funções Netlify bloqueadas. Log em `/home/orca/digif284-evidence/green-final.log`.
- `npm run build`: saída 0; executa `tsc && vite build && node scripts/build-api.mjs`. Log em `/home/orca/digif284-evidence/build-final.log`.
- Regressão segura em `home.spec.ts`, `navigation.spec.ts` e `pages.spec.ts`, excluindo interações de agendamento: 22 passaram, 1 falhou. O teste espera o link “Saiba mais sobre a jornada”, ausente em `Hero.tsx` também na base; log em `/home/orca/digif284-evidence/regressao.log`. Resolução DNS externa bloqueada no navegador; nenhum formulário foi enviado.
- `git diff --check`: saída 0 após ajuste dos finais de linha.

## Revisão visual e limites

Capturas locais em `/home/orca/digif284-evidence/`: `home-mobile.png`, `home-desktop.png`, `mesa-mobile.png` e `mesa-desktop.png`. Inspeção visual em Chrome para mobile e desktop, com cookies recusados e chamadas externas bloqueadas. Testes automatizados verificaram 320, 390, 768 e 1440 px, foco, URL, reload, conteúdo, imagem e overflow. O widget global de WhatsApp permanece sobreposto ao conteúdo em mobile, como no site existente.

Stitch MCP e browser harness compartilhado indisponíveis nesta sessão; nenhuma geração foi alegada. O pacote `@google/design.md` não está instalado: `npm exec --no -- @google/design.md --help` saiu 1 sem instalar pacote, portanto o lint não foi executado. Revisão visual seguiu os tokens existentes e as restrições de foco, tamanho e ausência de gradientes novos; revisão humana permanece pendente.

Para preview local, após `npm ci` e `npm run build`, executar `npm run preview -- --host 127.0.0.1 --port 4184 --strictPort`; acesso direto à rota retornou HTTP 200 durante QA. O servidor foi encerrado ao final da verificação.
