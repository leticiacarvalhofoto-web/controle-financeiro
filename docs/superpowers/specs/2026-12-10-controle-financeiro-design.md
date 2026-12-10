# Controle financeiro pessoal — design (resumo)

Documento completo e aprovado: https://claude.ai/artifact/DzypJoWmPdVYBrRxXRHybd
Autoria do projeto: Renon Martins. Aprovado por Letícia em 2026-12-10 ("pode rodar. interface amigável, cores suaves").

- Objetivo: ver para onde vai o dinheiro. Lançar gasto em segundos (valor, categoria, salvar; data = hoje; descrição opcional).
- Entradas e saídas. Painel Semana/Mês (semana começa na segunda), setas para períodos anteriores: Entrou, Saiu, Saldo, barras por categoria (maior primeiro), "Vence em breve" (7 dias) + atrasadas em destaque.
- Lançamentos: lista por dia (mais recente primeiro, total do dia), filtro por categorias (várias) e tipo; tocar edita; apagar com desfazer.
- Recorrentes: frequência mensal (padrão) / semanal / anual, dia de vencimento. No vencimento aparece "a pagar"; "Paguei" cria a saída (valor editável). Só conta no painel depois de paga. Pausar/encerrar. Dia 29–31 cai no último dia em meses curtos. Vencidas ficam destacadas até pagas. Entradas também podem ser recorrentes. Aba Recorrentes mostra contador de atrasadas.
- Lembretes: SÓ dentro do app (sem push, sem servidor).
- Ajustes: categorias (renomear, esconder, criar), exportar/importar backup (JSON), exportar CSV, lembrete de backup após 30 dias, Sobre (Renon Martins).
- Categorias de saída: Despesas estúdio (fixa no topo), Mercado, Alimentação fora, Moradia, Contas da casa, Transporte, Saúde e farmácia, Educação, Lazer, Compras e vestuário, Beleza e cuidados, Assinaturas, Pets, Presentes, Impostos e taxas, Outros. Entrada: Trabalho e serviços, Salário, Pix recebido, Reembolso, Outros.
- Restrições: PWA no iPhone (Safari, tela inicial), dados só no aparelho (IndexedDB), pt-BR, R$ 1.234,56, dd/mm/aaaa, custo zero, funciona offline. Valores sempre positivos; o tipo define soma/subtração.
- Visual: interface amigável, cores suaves, letras grandes, poucos elementos.
