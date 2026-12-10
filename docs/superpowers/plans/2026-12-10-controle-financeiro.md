# Controle Financeiro Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PWA pessoal de controle financeiro para iPhone: lançar entradas/saídas, painel semanal/mensal por categoria, recorrentes com "Paguei" e avisos dentro do app.

**Architecture:** SPA estática (Vite) sem servidor. Lógica pura e testada em `src/domain/*` (dinheiro, períodos, agregação, recorrência, backup). Persistência no IndexedDB via Dexie em `src/db/*`. Telas React em `src/screens/*`, navegação por abas com estado local (sem router).

**Tech Stack:** React 18, TypeScript, Vite, Dexie + dexie-react-hooks, vite-plugin-pwa, Vitest + fake-indexeddb + @testing-library/react.

**Spec:** `docs/superpowers/specs/2026-12-10-controle-financeiro-design.md`

## Global Constraints

- Textos em pt-BR; moeda `R$ 1.234,56` (Intl pt-BR BRL); datas `dd/mm/aaaa`; datas internas como string `YYYY-MM-DD` no fuso do aparelho.
- Valores guardados em centavos inteiros, sempre positivos; `type: 'in' | 'out'` define o sinal.
- Semana começa na segunda-feira.
- Nenhuma chamada de rede além de servir o site; tudo funciona offline.
- Autoria "Renon Martins" na tela Sobre, `package.json` (`author`) e README.
- Visual: cores suaves (fundo creme claro, verde-sálvia para entradas, coral suave para saídas), fonte do sistema, alvos de toque ≥ 44px, respeita safe-area do iPhone.

## Review Focus

1. Valor digitado com vírgula ("12,50", "1.234,5") → 1250 / 123450 centavos; vazio/zero não salva.
2. Recorrente mensal com dia 31 → fevereiro vence dia 28/29; março volta ao 31.
3. Recorrente atrasada vários períodos → cada vencimento aparece como atrasado; "Paguei" quita só o mais antigo.
4. Importar backup inválido ou de outro app → erro amigável, nada é apagado.
5. Semana que cruza meses (ex.: 29/12 a 04/01) → total semanal inclui os dois meses.

---

### Task 1: Projeto base + domínio de dinheiro e datas

**Files:** Create `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/domain/money.ts`, `src/domain/dates.ts`, `src/domain/*.test.ts`

**Produces:**
- `parseMoney(input: string): number | null` (centavos), `formatMoney(cents: number): string`
- `todayISO(): string`, `formatDate(iso: string): string` (dd/mm/aaaa), `addDays(iso, n)`, `weekRange(iso): {start, end}` (seg–dom), `monthRange(iso): {start, end}`, `shiftPeriod(kind: 'week'|'month', iso, delta): string`, `periodLabel(kind, iso): string`

- [ ] Testes: `parseMoney('12,50')===1250`, `parseMoney('1.234,5')===123450`, `parseMoney('')===null`, `parseMoney('0')===null`; `formatMoney(123456)` contém `1.234,56`; `weekRange('2026-12-31')` = `{start:'2026-12-28', end:'2027-01-03'}`; `monthRange('2026-02-10').end==='2026-02-28'`.
- [ ] Rodar `npx vitest run` → FAIL; implementar; → PASS; commit.

### Task 2: Recorrência

**Files:** `src/domain/recurrence.ts`, `src/domain/recurrence.test.ts`

**Produces:** `type Frequency = 'weekly'|'monthly'|'yearly'`; `nextDue(fromISO: string, freq: Frequency, anchorDay: number, anchorMonth?: number): string`; `pendingDues(rec: Recurring, todayISO: string, horizonDays: number): {due: string, status: 'overdue'|'today'|'upcoming'}[]` — vencimentos de `rec.nextDue` até hoje+horizonte, parando em `rec.endDate`; vazio se `paused`.

- [ ] Testes: mensal dia 31 de `2027-01-31` → `2027-02-28` → `2027-03-31`; anual 29/02; semanal +7; atrasada 3 meses gera 3 `overdue`; pausada → `[]`.
- [ ] FAIL → implementar → PASS → commit.

### Task 3: Banco local e modelos

**Files:** `src/db/db.ts`, `src/db/seed.ts`, `src/db/actions.ts`, `src/db/actions.test.ts`

**Produces:**
- Tipos: `Category {id, name, type, emoji, color, hidden, order, fixed?}`, `Entry {id, type, amount, categoryId, date, note?, recurringId?, createdAt}`, `Recurring {id, type, amount, categoryId, note, frequency, anchorDay, anchorMonth?, nextDue, endDate?, paused}`.
- `db` (Dexie 'controle-financeiro' v1); `ensureSeed()` cria categorias do spec (Despesas estúdio `fixed`, order 0).
- `addEntry`, `updateEntry`, `deleteEntry` (retorna o registro para desfazer), `addRecurring` (se a data informada ≤ hoje cria também o lançamento? Não: cria só a recorrente com `nextDue` = primeira data ≥ data inicial), `markPaid(recId, amountCents): Entry` (cria Entry na data do vencimento, avança `nextDue`).
- [ ] Testes com fake-indexeddb: seed idempotente; `markPaid` cria saída e avança mês; despesa recorrente não aparece em entries antes de paga.
- [ ] FAIL → implementar → PASS → commit.

### Task 4: Agregação do painel + backup

**Files:** `src/domain/summary.ts`, `src/domain/backup.ts`, testes

**Produces:** `summarize(entries: Entry[], range): {inCents, outCents, balance, byCategory: {categoryId, cents}[]}` (só saídas, desc); `groupByDay(entries): {date, total, items}[]` (desc); `exportBackup(data): string` (JSON com `app:'controle-financeiro'`, `version:1`), `parseBackup(text): BackupData` (lança `Error('Arquivo de backup inválido')`); `toCSV(entries, categories): string` (`;` separado, vírgula decimal).
- [ ] Testes cobrindo Review Focus 4 e 5.
- [ ] FAIL → implementar → PASS → commit.

### Task 5: Telas, tema e PWA

**Files:** `src/App.tsx`, `src/theme.css`, `src/components/{TabBar,AmountKeypad,CategoryGrid,Sheet,BarList}.tsx`, `src/screens/{Dashboard,Entries,EntryForm,Recurrings,Settings,About}.tsx`, `public/icons/*`, `vite.config.ts` (PWA manifest: nome "Controle Financeiro", `display: standalone`, `start_url: './'`, ícones 192/512 + apple-touch-icon)

- Abas: Painel, Lançamentos, Recorrentes (badge com atrasadas), Ajustes; botão + flutuante abre `EntryForm` em folha inferior.
- `EntryForm`: valor primeiro (input `inputmode="decimal"` em foco), Saída/Entrada, grade de categorias, Salvar; extras: descrição, data, Recorrente (frequência + dia).
- `Dashboard`: Semana|Mês, setas, cartões Entrou/Saiu/Saldo, `BarList` por categoria (toque → Lançamentos filtrado), "Vence em breve"/atrasadas com "Paguei" (pergunta valor).
- `Entries`: chips de filtro (multi), tipo, lista por dia, tocar edita, botão apagar + toast "Desfazer".
- `Settings`: backup (download JSON/CSV via `Blob`; no iOS usa `navigator.share` com arquivo quando disponível), importar (input file), aviso se último backup > 30 dias, categorias (renomear/esconder/criar), Sobre.
- [ ] Teste de fumaça (Testing Library): app renderiza, lançar 12,50 em Mercado aparece no painel do mês.
- [ ] `npm run build` sem erros; commit.

### Task 6: Verificação e publicação

- [ ] `npx vitest run` e `npm run build` verdes; abrir build em navegador headless (Playwright, viewport iPhone 390×844) e capturar telas.
- [ ] Publicar build estático (GitHub Pages) e entregar link + instruções "Compartilhar → Adicionar à Tela de Início".
