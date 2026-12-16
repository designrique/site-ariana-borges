# DIGIF-284: revisão do checkout antes de commit e push

Base:9ca491d mais WIP da integração. Henrique autorizou revisão/commit/push, não merge/deploy. Escritor único: Hermes principal no worktree Orca DIGIF-284-restaurar-original.

## Método

Duas sessões independentes Hermes one-shot, com override de provedor/modelo por execução (`--provider nous -m deepseek-v4-flash --ignore-rules -t ''`), receberam fontes congeladas no prompt e não editaram arquivos nem usaram rede/ferramentas. Não houve mudança na configuração global do Hermes. A revisão Padrões foi recuperada do histórico após timeout da chamada agregadora: sessão `local-3ea6ce80f3609bd02d5db774aee486db339cb3b2a23773c600c80f40d4b379b9`, resposta armazenada268038. A primeira tentativa Spec ficou sem mensagens; foi refeita em invocação individual e produziu parecer. Não tratada a tentativa vazia como aprovação.

## Padrões / segurança

- **Lock abandonado após crash, severidade média:** risco operacional real e já documentado no procedimento de recuperação manual. Mantido sem TTL automático, pois liberar lock de worker ainda ativo poderia duplicar efeitos. Implantação exige único processo/volume e conciliação de locks; não anunciar recuperação automática.
- **Escrita inicial parcial, média-baixa:** não reproduz o cenário alegado de comprador pago. A chamada /links só ocorre após writeFile completar e a URL só sai após save atômico do slug. Crash inicial pode deixar registro órfão, mas nenhuma URL foi entregue por essa execução. Risco de perda de disco continua exigindo volume/backup.
- **Órfãos em falha upstream/save, baixa:** risco de acúmulo aceito/documentado; não limpar automaticamente registros que podem corresponder a links sem expiração. Sem retorno ao cliente antes de vincular slug.
- **Teto global e DoS, baixa:** limite20/min por processo é uma proteção agregada com ceiling explícito, não limite por cliente. Controle por cliente na borda é recomendação de ativação; não alegar imunidade a DoS distribuído.
- **Webhook pendente400, baixa:** ajustado para503 transitório, permitindo retentativa sem afirmar compra. Identidade/valor incorretos continuam400; página de retorno pendente continua sem sucesso.
- **Allowlist de URL divergente entre browser e servidor, baixa:** browser agora também rejeita porta explícita não padrão. Teste UI falhou antes do fix e passou depois.

## Spec

- **Origem de prévia supostamente403:** não confirmado. A allowlist inclui a variável `origin`, logo a própria origem configurada é aceita. O teste positivo da API usa esse mesmo Origin e passa; não alargar a lista indiscriminadamente.
- **Helper não valida body.product:** não é endpoint público. O adapter create-checkout exige igualdade exata ao produto antes de chamá-lo; arquivos `_` são excluídos dos entry points. Não há bypass público demonstrado.
- **Retry de webhook:** tratado no ajuste400 para503 descrito acima.
- **Guarda de diretório público depende de cwd:** confirmado e corrigido. O caminho dist é derivado do endereço do bundle .server/api, não da pasta de execução. Regressão muda cwd e tenta configurar persistência sob dist: RED recebeu200 contra503, GREEN rejeita sem criar link.
- **Quota de volume e formato Brevo:** retenção/backup e controle de volume permanecem operação declarada. Payload usa `to: [{name,email}]`, formato esperado; não foi demonstrado erro de contrato. Envio real continua não testado, conforme gate financeiro e ausência de autorização para e-mail de teste.

## Resultado e verificação posterior

- **12 testes Playwright passaram**, incluindo o novo caso de porta recusada, quatro viewports, CTAs, erros, retorno válido/pendente/ausente/produto errado e navegação financeira simulada.
- **Suíte Node composta passou**, incluindo diretório público rejeitado apesar de cwd diferente, webhook pendente503, vínculo de pedido/slug/valor, concorrência/replay, e-mail incerto e teto429.
- `npm run build`: saída0. Check Kundalini legado: OK. Diff-check com cr-at-eol permitido: saída0, preservando CRLF existente.
- Correções posteriores aos pareceres foram verificadas pelo coordenador por leitura e regressões RED/GREEN; não foi simulado um segundo parecer independente aprovando essas correções.

A revisão técnica está concluída com riscos operacionais explícitos acima. Branch continua draft/in_review, cobrança desligada e sem merge/deploy. Ativação depende de aprovação de publicação, volume persistente, configuração e gate real descritos em DIGIF-284-checkout.md.
