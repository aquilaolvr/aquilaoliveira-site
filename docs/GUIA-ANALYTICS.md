# Guia manual — Ativar rastreamento e painel "Acessos do site"

Checklist de tudo o que precisa ser feito manualmente (sem código) para os rastreadores e a nova sub-aba **Acessos do site** em `/admin/dashboard` entrarem no ar.

---

## 1. Publicar o código no ar (GitHub → Cloudflare)

- [x] PR #12 e PR #13 juntados na `main` (carrossel, rastreadores e sub-aba **Acessos do site**).
- [ ] Cada merge na `main` publica sozinho. Conferir em **Cloudflare → Workers & Pages → aquilaoliveira-site → Deployments**.

---

## 2. Criar a tabela de acessos no Supabase *(obrigatório · ~30 s)*

> Sem este passo o site continua funcionando normal, mas a sub-aba **Acessos do site** fica vazia aguardando a tabela. **Não precisa criar nenhuma variável nova na Cloudflare para esta parte.**

- [ ] Acesse o projeto no **Supabase** → menu lateral **SQL Editor** → **New query**.
- [ ] Copie todo o conteúdo de `supabase/migrations/0028_analytics.sql` (ou cole o bloco abaixo) e clique em **Run**:

```sql
create table if not exists public.site_events (
  id          bigserial primary key,
  criado_em   timestamptz not null default now(),
  sessao      text not null,
  evento      text not null,
  pagina      text not null,
  origem      text,
  referrer    text,
  dispositivo text,
  dados       jsonb not null default '{}'::jsonb
);

create index if not exists idx_site_events_criado on public.site_events (criado_em desc);
create index if not exists idx_site_events_evento on public.site_events (evento, criado_em desc);

alter table public.site_events enable row level security;

revoke all on public.site_events from anon, authenticated;
grant select, insert, delete on public.site_events to service_role;
grant usage, select on sequence public.site_events_id_seq to service_role;
```

- [ ] Confira que retornou `Success` (pode rodar mais de uma vez sem problema).

---

## 3. Testar o painel próprio

- [ ] Abra `https://aquilaoliveira.com` numa **aba anônima** (fora do `/admin`).
- [ ] Role a página, arraste o Carrossel 3D, clique em um projeto, vá em `/projetos` e clique em algum filtro.
- [ ] Entre no painel → **Dashboard** → clique na sub-aba **Acessos do site** (`/admin/dashboard?aba=acessos`).
- [ ] Confira se apareceram: visitas, sessões, origem, projeto aberto, interação no carrossel e filtro usado.

---

## 4. Microsoft Clarity — mapas de calor e gravações de tela

- [x] ID do projeto (`zre5vx6pmu`) já está no código; não precisa de variável.
- [ ] Ver os dados em https://clarity.microsoft.com ou pelo botão **Mapas de calor (Clarity) ↗** da sub-aba **Acessos do site**.

> Para usar outro projeto: `NEXT_PUBLIC_CLARITY_ID` em **Cloudflare → Settings → Build → Variables** e nas variáveis do worker, e publicar de novo.

---

## 5. Google Analytics 4

- [x] ID da métrica (`G-374MC18X2V`) já está no código; não precisa de variável.
- [ ] Depois do deploy, abrir o site numa aba anônima (sem bloqueador de anúncios; o Brave bloqueia o GA) e conferir em **Google Analytics → Relatórios → Tempo real**. O aviso "A coleta de dados não está ativa" pode levar até 48 h para sumir.

> Para usar outra propriedade: `NEXT_PUBLIC_GA_ID` em **Cloudflare → Settings → Build → Variables** e publicar de novo.

- [ ] *(Opcional, para detalhar os eventos nos relatórios históricos do GA4)*: em **Administrador → Exibição de dados → Definições personalizadas → Criar dimensão personalizada**, cadastre com escopo **Evento**: `slug`, `origem`, `local`, `acao`, `filtro`, `tipo`, `destino`, `marco`.

---

## 6. (Recomendado) Links com UTM para medir "por onde chegam" com precisão

Apps como Instagram e WhatsApp muitas vezes não enviam o `referrer` para o site (fazendo o acesso cair como **Direto**). Usando links com UTM nos lugares onde vocês divulgam o site, o Dashboard separa cada canal certinho:

- **Bio do Instagram:** `https://aquilaoliveira.com/?utm_source=instagram&utm_medium=bio`
- **Stories / Reels:** `https://aquilaoliveira.com/?utm_source=instagram&utm_medium=stories`
- **Assinatura / mensagens no WhatsApp:** `https://aquilaoliveira.com/?utm_source=whatsapp&utm_medium=contato`
- **Propostas / PDFs enviados a clientes:** `https://aquilaoliveira.com/?utm_source=proposta&utm_medium=pdf`
- **LinkedIn / Behance:** `https://aquilaoliveira.com/?utm_source=linkedin&utm_medium=perfil` · `https://aquilaoliveira.com/?utm_source=behance&utm_medium=perfil`
