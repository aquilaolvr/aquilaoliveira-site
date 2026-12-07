# Guia da próxima fase — tarefas para outra sessão

Cada tarefa abaixo é **um pedido separado**. Cole uma de cada vez numa sessão nova: sessões curtas gastam menos.
Antes da 1ª tarefa, anexe o seu **SQL / esquema das tabelas** (a sessão não deve inventar estrutura).

## Decisões já tomadas

| Assunto | Decisão |
|---|---|
| Site (Next.js, painel, login) | **Netlify** (plano Personal, US$ 9/mês, já pago). Publica sozinho a cada merge na `main`. |
| DNS do domínio | **Cloudflare grátis** (importa os registros sozinha; camada extra contra ataques). |
| Hostinger | **Cancelar** — só depois do DNS migrado e testado (passo a passo no fim). |
| Domínio | Continua no **Squarespace Domains** (ex-Google Domains). Renovação anual separada. |
| E-mail | **Google Workspace** — não muda; só copiar os registros dele para a Cloudflare. |
| Dados dos clientes | Ficam no **Supabase**. A proteção que mais pesa é lá: RLS por tabela, chaves fora do código e aprovação de operadores. A Cloudflare ajuda na porta de entrada, não substitui isso. |

## Qual modelo usar

| Tarefa | Modelo | Por quê |
|---|---|---|
| 1. Importar a base | **Sonnet** | Trabalho mecânico com o seu SQL |
| 2. Aprovação de operadores | **Opus, esforço médio** + `/security-review` no fim | Acesso e segurança dos dados dos clientes |
| 3. Lista com tag vermelha | **Sonnet** | Tela e filtros |
| 4. Página de publicação | **Sonnet** | Formulário e página |

---

## Contexto (cole junto com qualquer tarefa)

```
Repositório: aquilaolvr/aquilaoliveira-site. Trabalhe na branch `next`; abra PR para `main` só quando eu pedir.
Stack: Next.js 16 (App Router; leia node_modules/next/dist/docs/ antes de escrever código — AGENTS.md),
React 19, Supabase (@supabase/ssr), deploy na Netlify. Visual público em app/v2.css (classes .v2-*);
painel em app/admin.css (classes .op-*).

Arquivos que importam:
- lib/admin.ts → requireAdmin(): toda página e ação do painel chama isso.
- lib/env.ts → ADMIN_EMAILS (lista de operadores) e checagens de configuração.
- lib/supabase/server.ts → sessionClient() (sessão do usuário) e serviceClient() (service role: SÓ no servidor, SÓ depois de requireAdmin).
- app/admin/login/ (login, "Esqueci a senha", "Primeiro acesso" em actions.ts), app/admin/redefinir/ (nova senha).
- app/admin/page.tsx (lista), app/admin/projetos/[id]/ (edição), app/admin/actions.ts (salvar/publicar).
- supabase/migrations/0001…0005 → tabelas atuais (projects, jobs, job_logs, frameio_auth, instagram_seen).
- lib/types.ts → tipo Project.

Regras:
- Não invente tabelas/colunas: use o esquema que eu anexei. Mudança no banco = nova migration numerada em supabase/migrations/.
- RLS ligado em toda tabela nova; visitante nunca lê dado de operador.
- Antes de commitar: npx tsc --noEmit, npm test, npm run build (rm -rf .next antes, se der erro estranho de tipos).
- Commits pequenos, mensagem em português. Não mexa em textos/visual fora do pedido.
```

---

## Tarefa 1 — Importar a base de projetos

```
Anexei o SQL/esquema da minha base de projetos (vinda do Notion). Tarefa:
1. Compare com supabase/migrations/0001_init.sql (tabela projects). Liste as diferenças antes de mexer.
2. Escreva a migration que adapta/importa SEM apagar o que já existe (o site público lê projects).
3. Só os campos principais vão para o painel: título, cliente, ano, categoria, função, link do projeto final,
   capa, status. O resto fica no banco, mas não aparece na tela.
4. Não rode nada no Supabase de produção: me entregue o .sql para eu colar no SQL Editor.
```

## Tarefa 2 — Aprovação de operadores pelo meu painel

```
Hoje entra quem está em ADMIN_EMAILS (Netlify). Quero aprovar pelo painel:
1. Nova env OWNER_EMAILS (só eu). Dono sempre entra e vê a tela /admin/operadores.
2. Tabela operators (email único, status: pendente | aprovado | bloqueado, aprovado_por, criado_em) com RLS
   (só service role escreve). Use o meu esquema se ele já tiver essa tabela.
3. "Primeiro acesso" (app/admin/login/actions.ts): qualquer e-mail pode pedir, mas vira "pendente".
   Conta criada, link de senha enviado, MAS requireAdmin() bloqueia até eu aprovar
   (mensagem: "Seu acesso está aguardando aprovação").
4. /admin/operadores: lista com botões Aprovar / Bloquear. Só o dono vê.
5. Manter ADMIN_EMAILS funcionando como "já aprovados" para não trancar quem já usa.
6. Teste: e-mail pendente não entra; aprovado entra; bloqueado não entra; link vazado não dá acesso.
```

## Tarefa 3 — Lista de projetos com busca e tag vermelha

```
No painel (app/admin/page.tsx):
1. Campo de busca (título, cliente, ano) e filtro por status.
2. Mostrar só os campos principais da Tarefa 1.
3. Se o projeto não tem link do projeto final: tag vermelha "SEM PROJETO FINAL" e o botão Publicar desabilitado
   (com explicação ao passar o mouse).
4. Ordenar: rascunhos sem link final primeiro (o que falta resolver).
```

## Tarefa 4 — Página de publicação (estilo blog)

```
Na edição do projeto (app/admin/projetos/[id]/):
1. Bloco "Página do projeto": texto (parágrafos simples), fotos (stills) com reordenar, vídeo final, ficha técnica.
2. Botão "Pré-visualizar" abre /projeto/[slug] como vai ficar.
3. "Publicar" só com: título, capa e link final. Mostra o que falta.
4. A página pública /projeto/[slug] já existe no visual novo: só passe a ler os campos novos.
```

---

## Dicas para gastar menos

- Uma tarefa por sessão. Terminou, abra outra.
- Mande o SQL e os detalhes **na primeira mensagem**; evite ir pedindo aos pouquinhos.
- Siga a tabela "Qual modelo usar" lá em cima.
- Na tarefa 2, termine sempre com `/security-review` antes de publicar.

---

## Mudar o DNS para a Cloudflare e cancelar a Hostinger (manual, sem código)

1. Crie uma conta grátis em cloudflare.com → **Add a site** → `aquilaoliveira.com` → plano **Free**.
2. A Cloudflare importa sozinha os registros que estão hoje na Hostinger. **Confira** se vieram:
   - os do site (apontando para a Netlify);
   - os do **Google Workspace**: MX, TXT do SPF, TXT do DKIM (`google._domainkey`) e o TXT de verificação do Google.
   Se faltar algum, copie do hPanel (Hostinger → Domínios → DNS) antes de seguir.
3. Nos registros do site (os que apontam para a Netlify), deixe a **nuvem cinza ("DNS only")**, para não brigar com o certificado da Netlify.
4. No **Squarespace Domains**, troque os **nameservers** pelos dois que a Cloudflare mostrar.
5. Espere **24 a 48 h**. Teste: o site abre com cadeado (https) e o Gmail recebe e-mail de fora.
6. Na Netlify (Domain management), confira que o domínio aparece verificado e com certificado ativo.
7. **Só então** cancele o plano de hospedagem da Hostinger.
