# Guia manual — Ativar rastreamento e painel "Acessos do site"

Checklist de tudo o que precisa ser feito manualmente (sem código) para os rastreadores e a nova sub-aba **Acessos do site** em `/admin/dashboard` entrarem no ar.

---

## 1. Publicar o código no ar (GitHub → Netlify)

- [ ] **PR #12** (`next` → `main`): revisar e fazer **Merge** (melhorias de velocidade do carrossel 3D e rodapé).
- [ ] **PR #13** (`feat/rastreamento-analytics` → `main`): revisar e fazer **Merge** (rastreadores + sub-aba **Acessos do site**).
- [ ] Conferir na **Netlify → Deploys** que o deploy da `main` ficou como **Published**.

---

## 2. Criar a tabela de acessos no Supabase *(obrigatório · ~30 s)*

> Sem este passo o site continua funcionando normal, mas a sub-aba **Acessos do site** fica vazia aguardando a tabela. **Não precisa criar nenhuma variável nova na Netlify para esta parte.**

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

## 4. (Opcional) Ligar Microsoft Clarity — mapas de calor e gravações de tela *(grátis · ~3 min)*

> Faça este bloco só se quiser também assistir gravações de tela dos visitantes e ver mapas de calor visuais de clique/rolagem.

- [ ] Acesse https://clarity.microsoft.com e faça login (conta Microsoft ou Google).
- [ ] Clique em **Add new project**:
  - Name: `Áquila Oliveira`
  - Website URL: `https://aquilaoliveira.com`
- [ ] Em **Settings → Overview**, copie o **Project ID** (um código curto, ex.: `abc123xyz`).
- [ ] Na **Netlify** → **Site configuration → Environment variables** → **Add a variable**:
  - Key: `NEXT_PUBLIC_CLARITY_ID`
  - Value: *(cole o Project ID)*
- [ ] Em **Deploys**, clique em **Trigger deploy → Deploy site**.
- [ ] Depois do deploy, o botão **Mapas de calor (Clarity) ↗** passa a aparecer automaticamente dentro da sub-aba **Acessos do site** do Dashboard.

---

## 5. (Opcional) Ligar Google Analytics 4 *(grátis · ~5 min)*

> O painel próprio do Dashboard já mostra visitas, tempo médio, origem, projetos e eventos. Só precisa ligar o GA4 se quiser relatórios extras do Google (ex.: cidade exata, demografia ou integração com Google Ads).

- [ ] Acesse https://analytics.google.com → **Administrador** (engrenagem) → **Criar → Propriedade** (nome `Áquila Oliveira`, fuso horário Brasil/Bahia, moeda BRL).
- [ ] Escolha **Web**, coloque `https://aquilaoliveira.com` e copie o **ID da métrica** (`G-XXXXXXXXXX`).
- [ ] Na **Netlify** → **Site configuration → Environment variables** → **Add a variable**:
  - Key: `NEXT_PUBLIC_GA_ID`
  - Value: `G-XXXXXXXXXX`
- [ ] Em **Deploys**, clique em **Trigger deploy → Deploy site**.
- [ ] *(Opcional, para detalhar os eventos nos relatórios históricos do GA4)*: em **Administrador → Exibição de dados → Definições personalizadas → Criar dimensão personalizada**, cadastre com escopo **Evento**: `slug`, `origem`, `local`, `acao`, `filtro`, `tipo`, `destino`, `marco`.

---

## 6. (Recomendado) Links com UTM para medir "por onde chegam" com precisão

Apps como Instagram e WhatsApp muitas vezes não enviam o `referrer` para o site (fazendo o acesso cair como **Direto**). Usando links com UTM nos lugares onde vocês divulgam o site, o Dashboard separa cada canal certinho:

- **Bio do Instagram:** `https://aquilaoliveira.com/?utm_source=instagram&utm_medium=bio`
- **Stories / Reels:** `https://aquilaoliveira.com/?utm_source=instagram&utm_medium=stories`
- **Assinatura / mensagens no WhatsApp:** `https://aquilaoliveira.com/?utm_source=whatsapp&utm_medium=contato`
- **Propostas / PDFs enviados a clientes:** `https://aquilaoliveira.com/?utm_source=proposta&utm_medium=pdf`
- **LinkedIn / Behance:** `https://aquilaoliveira.com/?utm_source=linkedin&utm_medium=perfil` · `https://aquilaoliveira.com/?utm_source=behance&utm_medium=perfil`
