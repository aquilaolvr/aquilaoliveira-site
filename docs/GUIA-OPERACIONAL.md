# Guia operacional — tarefas manuais (sem código)

Marque cada item quando terminar. Siga a ordem: cada bloco depende do anterior.

---

## 1. Cloudflare (DNS) — esperar ativar

- [ ] Cloudflare → `aquilaoliveira.com` → status **Ativo** (leva de minutos a 24 h; chega e-mail avisando).
- [ ] Cloudflare → **DNS → Registros**, confira que existem:
  - [ ] **MX** → `smtp.google.com` (ou os `aspmx.l.google.com`). **Sem ele, nenhum e-mail chega.**
  - [ ] **TXT** com `v=spf1 include:_spf.google.com ~all` (SPF do Google)
  - [ ] **TXT** `google._domainkey` (DKIM do Google)
  - [ ] **TXT** `google-site-verification=…`
  - [ ] Registros do site (**A** e/ou **CNAME** `www`) apontando para a Netlify, com **nuvem cinza (DNS only)**
- [ ] Squarespace → Servidores de nomes mostra **só** `donovan.ns.cloudflare.com` e `maleah.ns.cloudflare.com`.

## 2. Netlify (site)

- [ ] **Deploys**: o último deploy da `main` está como **Published**.
- [ ] **Domain management**: `aquilaoliveira.com` e `www.aquilaoliveira.com` aparecem verificados, com **HTTPS/certificado ativo**.
- [ ] **Environment variables** preenchidas: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAILS` (e-mails dos operadores, separados por vírgula). Mudou variável → **Trigger deploy**.

## 3. Supabase (login do painel)

- [ ] **Authentication → URL Configuration**:
  - Site URL: `https://aquilaoliveira.com`
  - Redirect URLs: `https://aquilaoliveira.com/admin/auth/callback`
- [ ] Teste: `aquilaoliveira.com/admin/login` → **Primeiro acesso** com o seu e-mail → chega o link → cria a senha → entra no painel.
- [ ] Observação: o envio de e-mails do Supabase grátis é limitado (poucos por hora). Se o link não chegar, espere uns minutos e tente de novo.

## 4. Testes finais

- [ ] Site abre com cadeado em `https://aquilaoliveira.com` (home nova, Sobre, Trabalhos).
- [ ] De um **Gmail pessoal**, mande e-mail para o seu `@aquilaoliveira.com` → chegou.
- [ ] De um **Gmail pessoal**, mande para `operacional@aquilaoliveira.com` → chegou para os participantes.

## 5. Grupo `operacional@aquilaoliveira.com` (Google)

Já criado. Ajustes que faltam:

- [ ] Google Admin → **Diretório → Grupos → Operacional → Configurações**:
  - Moderação de mensagens: **Sem moderação** (senão os e-mails das plataformas ficam em "Pendente").
  - Quem pode postar: inclui **Externos**.
  - Permitir membros fora da organização: **ativado**.
- [ ] **Participantes** adicionados com **Adicionar diretamente** (Gmail de cada editor).
- [ ] Mandar a mensagem para o time (abaixo).
- [ ] Ler o que chega: `groups.google.com` → **Operacional** → **Conversas** (e aba **Pendente**, se houver).
- [ ] Antes de cadastrar em cada plataforma, confira se os termos dela permitem conta compartilhada.

**Mensagem para o time:**

> Oi, pessoal! A partir de agora usamos o **operacional@aquilaoliveira.com** para as plataformas de trabalho.
> • Vocês já estão no grupo: códigos de login, recuperação de senha e avisos chegam direto no Gmail de vocês.
> • Para entrar numa plataforma, usem **operacional@aquilaoliveira.com** como login; o código chega no seu Gmail.
> • Não troquem senha nem e-mail das contas sem me avisar.
> • Código recebido: usem e apaguem; não repassem para ninguém de fora.

## 6. Operadores do painel

- [ ] Netlify: crie `OWNER_EMAILS` com o seu e-mail → **Trigger deploy**. Rode no Supabase a migration `0008_operadores.sql`.
- [ ] Mande para ele: "Entre em **aquilaoliveira.com/admin/login**, clique em **Primeiro acesso**, digite o seu e-mail e crie a senha pelo link que chegar." Depois entre em **/admin/operadores** e clique em **Aprovar**.
- [ ] Quem sair da equipe: **Bloquear** em /admin/operadores (e tire de `ADMIN_EMAILS` e do grupo Operacional).

## 7. Hostinger — cancelar por último

Só depois dos blocos 1 a 4 funcionando:

- [ ] hPanel → cancele **só o plano de hospedagem**.
- [ ] O domínio **não** está na Hostinger (está no Squarespace, via Google Workspace) — renovação dele é separada.

---

Depois disso: tarefas de código em `docs/GUIA-PROXIMA-FASE.md` (uma sessão nova por tarefa).
