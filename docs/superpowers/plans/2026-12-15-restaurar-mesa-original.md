# DIGIF-284: recuperar landing histórica

## Adendo prevalente: oferta informada por Marlon

Valor único R$698,00. Período21/12/2026 a10/01/2027,21dias inclusivos (America/Recife). Atualizar Hero, Cycles, Pricing, metadados e testes; remover planos333/555, economia antiga e33dias. Não inventar datas por fase. Depoimentos fictícios ficam fora da renderização, fonte arquivada preservada. Manter prévia/noindex e checkout inativo até resolver conteúdo e destino de inscrição. Nada de merge ou deploy nesta atualização.

## Plano anterior (histórico)

Fonte aprovada: commit `ebb417e` de designrique/site-ariana-borges. Restaurar estrutura original, não a campanha Mailchimp. Base desta revisão: `53c5bea`.

1. Teste RED: a rota deve mostrar o título original, os dois ciclos e os planos de 33 dias; manter CTA na home e rolagem no topo.
2. Recuperar componentes e tipos históricos sem reescrever seu conteúdo, registrar hashes de origem. Reutilizar o shell atual do site, sem duplicar nav/footer/chat. Não ativar Gemini nem checkout antigo. O commit ebb417e não tinha CheckoutModal.
3. Aviso persistente de prévia histórica: valores, datas, imagens e depoimentos de exemplo exigem validação. `noindex`. Não publicar esta revisão nem remover o aviso sem aprovação de conteúdo/oferta.
4. Executar Playwright desktop/mobile, build e inspeção visual. Entregar screenshots e branch/commit de revisão.

Não usar Stitch para redesenhar: pedido é restauração de fonte existente. O DESIGN.md atual segue válido para o shell; os componentes recuperados mantêm suas classes históricas. Registrar limitações originais em vez de mascará-las como oferta atual. Não alterar outros projetos, APIs, agendamento, main suja ou credenciais.
