# DIGIF-286: destino InfinitePay

## Causa comprovada
Um único POST /links autorizado, sem pagamento ou dados pessoais, retornou HTTP200 e URL com host checkout.infinitepay.io, pathname /institutoarianaborges e query lenc. A validação atual exige /institutoarianaborges/<slug> e rejeita o retorno legítimo. Não armazenar o link real em evidência pública.

## Mudança mínima
1. Testar criação com URL criptografada sintética, persistência e confirmação sem slug antecipado. RED antes do fix.
2. Aceitar exclusivamente os dois formatos no host HTTPS aprovado no servidor e no browser: /institutoarianaborges/<slug> e /institutoarianaborges?lenc=<token>. Preservar bloqueios de credenciais, portas e contas alheias.
3. Link lenc não contém invoice_slug. Vincular slug somente após /payment_check confirmar o pedido, pagamento e valor. Revalidar identidade sob lock para evitar disputa entre callbacks. Links legados mantêm slug antecipado.
4. Testar negativos, replay, pendente, valor errado e navegação interceptada sem rede externa. Rodar suítes Mesa e build, review independente, commit local.

## Limites
Escritor único Hermes principal no worktree Orca local. Não alterar preço, callbacks ou configuração. Nenhum novo link real, pagamento, e-mail, push, merge ou deploy. Publicação exige aprovação separada.
