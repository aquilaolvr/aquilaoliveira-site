# aquilaoliveira.com — site novo

Portfólio de **Áquila Oliveira** — Diretor Audiovisual · Artista Visual · Gestor de Operações Criativas (Salvador, BA).

Site em **Next.js 16** com banco e login no **Supabase** e um **worker em Python** que cria os projetos sozinho:
o vídeo entra (Frame.io ou link) → o sistema gera a **thumb animada** e cria um **rascunho** → o operador revisa no
**painel** e clica em **Publicar no site**.

> Branch `next` = site novo. Branch `main` = site estático atual (continua no ar até a troca).

---

## Sumário

1. [Situação atual](#situação-atual)
2. [Como funciona](#como-funciona)
3. [Rodar no seu computador](#rodar-no-seu-computador)
4. [Colocar no ar — passo a passo](#colocar-no-ar--passo-a-passo)
5. [Uso do painel (operadores)](#uso-do-painel-operadores)
6. [Entradas de vídeo](#entradas-de-vídeo)
7. [Thumb animada](#thumb-animada)
8. [Otimização e SEO](#otimização-e-seo)
9. [Banco de dados](#banco-de-dados)
10. [Estrutura do código](#estrutura-do-código)
11. [Variáveis de ambiente](#variáveis-de-ambiente)
12. [Testes](#testes)
13. [Limitações e pontos a conferir](#limitações-e-pontos-a-conferir)
14. [Próximos passos](#próximos-passos)

---

## Situação atual

| Parte | Situação |
|---|---|
| Site público (Home, Trabalhos, página do projeto) com os 51 projetos | ✅ pronto e testado |
| Otimização (WebP, carregamento sob demanda, meta tags, Open Graph, Schema, pixels após a 1ª interação) | ✅ pronto e medido |
| Painel: login dos operadores, recuperar senha, lista, edição, publicar | ✅ pronto — falta testar com o Supabase real |
| Thumb automática a partir de **link** (YouTube, Vimeo, Drive, Dropbox, .mp4) | ✅ pronto e testado com link direto — YouTube a testar no ar |
| Entrada automática pelo **Frame.io** (webhook + worker) | ✅ código pronto — falta credencial da Adobe e conferir a API |
| Sugestão de título e descrição pelo **Claude** | ✅ código pronto — precisa de `ANTHROPIC_API_KEY` |
| Entrada automática por **pasta do Google Drive** | ⏳ próximo passo |

Sem o Supabase configurado, o site já funciona com os 51 projetos de exemplo (`lib/seed-projects.json`).

---

## Como funciona

```
 ENTRADAS                         FILA (Supabase)              WORKER (Python + FFmpeg)              PAINEL
 ───────                          ──────────────               ────────────────────────              ──────
 Frame.io: vídeo na pasta  ──►  /api/frameio/webhook  ──►  jobs  ──►  baixa o vídeo                    /admin
   (ou verificação a cada 5 min)  valida e não duplica         │      sorteia 5 trechos de 1 s         revisa
 Painel: "colar link do vídeo" ───────────────────────────►    │      thumb 5 s (MP4+WebM) + capa      ajusta
 Painel: "Gerar nova thumb"   ────────────────────────────►    │      sobe para o Storage              publica ──► site
                                                               │      cria/atualiza o RASCUNHO
                                                               └──    (+ sugestão do Claude)
```

- O worker roda no **GitHub Actions**: na hora (acionado pelo site) e a cada 5 minutos.
- Cada etapa grava um registro visível no painel. Erro → projeto fica **falhou** com a mensagem.
- Nada é publicado sozinho: só o operador publica.

---

## Rodar no seu computador

Requisitos: Node 20+, Python 3.11+ e FFmpeg.

```bash
npm install
cp .env.example .env.local     # preencha o que tiver (sem nada, o site abre com os dados de exemplo)
npm run dev                    # http://localhost:3000 · painel em /admin
```

Worker:

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r worker/requirements.txt
python -m worker thumb-test meu_video.mp4     # testa só a thumb (sem banco nem internet)
python -m worker once                         # processa a fila uma vez
python -m worker run                          # fica rodando
```

---

## Colocar no ar — passo a passo

### 1. Supabase (banco, arquivos e login)

1. Crie um projeto em **supabase.com** (plano grátis serve para começar).
2. **SQL Editor** → rode, nesta ordem:
   1. `supabase/migrations/0001_init.sql`
   2. `supabase/migrations/0002_thumb_por_link.sql`
   3. `supabase/migrations/0003_indices.sql`
   4. `supabase/seed.sql` (os 51 projetos atuais)
3. **Authentication → Sign In / Providers**: desligue o cadastro público.
4. **Authentication → Users → Add user**: crie um usuário para cada operador (e-mail + senha).
5. **Authentication → URL Configuration → Redirect URLs**: adicione `https://SEU-SITE/admin/auth/callback` (recuperação de senha).
6. **Project Settings → API**: copie `Project URL`, `anon key` e `service_role key`.

### 2. Cloudflare Workers (o site)

O site roda na Cloudflare Workers (adaptador OpenNext). Passo a passo, cache, imagens e variáveis em
[docs/GUIA-CLOUDFLARE-WORKERS.md](docs/GUIA-CLOUDFLARE-WORKERS.md).

1. **Workers & Pages → aquilaoliveira-site → Settings → Build**: conecte o repositório, branch **`main`**.
2. **Settings → Variables and Secrets**: cadastre as variáveis do site (ver [tabela](#variáveis-de-ambiente)).
3. Faça o deploy e entre em `/admin/login` com um operador.

### 3. GitHub Actions (o worker)

Em **Settings → Secrets and variables → Actions** do repositório:

- **Secrets:** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `FRAMEIO_CLIENT_ID`, `FRAMEIO_CLIENT_SECRET`, `ANTHROPIC_API_KEY` (opcional)
- **Variables:** `FRAMEIO_AUTH_MODE`, `FRAMEIO_ACCOUNT_ID`, `FRAMEIO_FOLDER_ID`, `FRAMEIO_POLL`, `STORE_FULL_VIDEO`

Para o worker começar **na hora** (e não só a cada 5 min): crie um token *fine-grained* do GitHub com
**Contents: Read and write** neste repositório e coloque em `GITHUB_DISPATCH_TOKEN` nas variáveis do worker na Cloudflare.

> O workflow `.github/workflows/worker.yml` roda a partir da branch padrão do repositório. Enquanto o site novo
> estiver só na branch `next`, rode o worker manualmente (*Actions → Worker → Run workflow*, escolhendo `next`)
> ou leve o site novo para a `main` (ver [Próximos passos](#próximos-passos)).

### 4. Frame.io (opcional — entrada automática)

1. Em **developer.adobe.com/console**: *Create new project* → *Add API* → **Frame.io API**.
2. Credencial:
   - **OAuth Web App** (contas comuns): *Redirect URI* = `https://SEU-SITE/api/frameio/oauth/callback`. Use `FRAMEIO_AUTH_MODE=oauth`.
     Depois, logado no painel, abra **`/api/frameio/oauth/start`** uma vez e autorize.
   - **Server-to-Server** (só contas Enterprise no Adobe Admin Console): `FRAMEIO_AUTH_MODE=s2s`.
3. Preencha `FRAMEIO_CLIENT_ID`, `FRAMEIO_CLIENT_SECRET`, `FRAMEIO_ACCOUNT_ID` e `FRAMEIO_FOLDER_ID` (a pasta que dispara o fluxo).
4. Registre o webhook (vale para o workspace inteiro; o worker ignora o que estiver fora da pasta):

   ```bash
   curl -X POST "https://api.frame.io/v4/accounts/$FRAMEIO_ACCOUNT_ID/workspaces/$WORKSPACE_ID/webhooks" \
     -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
     -d '{"data": {"name": "Site — novos projetos", "url": "https://SEU-SITE/api/frameio/webhook", "events": ["file.ready"]}}'
   ```

   Guarde o *secret* da resposta em `FRAMEIO_WEBHOOK_SECRET`.
5. Sem webhook? Use `FRAMEIO_POLL=true`: o worker verifica a pasta a cada 5 minutos.

### 5. Claude (opcional — sugestão de título e descrição)

Coloque `ANTHROPIC_API_KEY` nos secrets do GitHub. O worker envia o nome da pasta/arquivo e 4 quadros do vídeo
e guarda a sugestão em campos separados. Modelo: `CLAUDE_MODEL` (padrão `claude-opus-5-5`), com troca automática
de modelo se houver recusa.

### 6. Pixels (opcional)

`NEXT_PUBLIC_CLARITY_ID` (Microsoft Clarity → *Settings → Overview → Project ID*), `NEXT_PUBLIC_GA_ID` e
`NEXT_PUBLIC_META_PIXEL_ID` na Cloudflare (variáveis de build e do worker). Só carregam depois da 1ª interação e nunca no painel.

---

## Uso do painel (operadores)

**Entrar:** `/admin/login` — mostrar/esconder senha, aviso de Caps Lock, lembra o último e-mail.
**Esqueci a senha** envia um link por e-mail → `/admin/redefinir`.
Quem pode entrar: o dono (`OWNER_EMAILS`), operadores **aprovados** em `/admin/operadores` e quem já está em `ADMIN_EMAILS`. **Novo operador:** peça para a pessoa clicar em **Primeiro acesso** em `/admin/login`; ela cria a senha pelo link do e-mail, mas o painel só abre depois que o dono aprovar em `/admin/operadores`. Bloquear lá vale até para quem está em `ADMIN_EMAILS`.

**Lista de projetos** — agrupada em *Falharam*, *Processando*, *Rascunhos* e *Publicados*.
A página se atualiza sozinha enquanto algo processa.

**Novo projeto a partir de um vídeo** — cole o link e clique em *Criar e gerar thumb*. O sistema baixa,
gera a thumb e cria o rascunho com o que conseguir do link (título, canal, ano, views…).

**Página do projeto:**

| Bloco | O que faz |
|---|---|
| Prévia | Thumb animada como vai aparecer no site |
| ↻ Gerar nova thumb | Sorteia novos trechos do mesmo vídeo |
| Vídeo de origem da thumb | Colar/trocar o link e gerar a thumb a partir dele |
| Sugestão do Claude | *Usar sugestão nos campos* copia para o formulário (não publica) |
| Formulário | Título, endereço, nº, ano, cliente, frente, grupo, função, descrição, vídeo do player, fotos extras, ordem, destaque, resultados |
| Salvar · Publicar no site · Despublicar | Publicado aparece no site em até 1 minuto |
| Registro | Cada etapa do processamento, com data e hora |

Automação: ao **salvar** um projeto que ganhou um link de vídeo e ainda não tem thumb, a thumb é pedida sozinha.

---

## Entradas de vídeo

| Entrada | Como chega | Observações |
|---|---|---|
| **Frame.io** | Webhook "arquivo pronto" ou verificação a cada 5 min | Baixa o original (ou o proxy de melhor qualidade). Projeto nasce como rascunho |
| **Link no painel** | Operador cola o link | YouTube, Vimeo, Google Drive (compartilhado), Dropbox, Instagram e `.mp4/.mov/.webm` direto ([yt-dlp](https://github.com/yt-dlp/yt-dlp)). Baixa só o vídeo, até 1080p. Dados públicos do link preenchem campos vazios |
| **Pasta do Google Drive** | — | Próximo passo |

Regras de segurança do link: só `http(s)`, endereços internos (localhost, rede privada) são recusados, limite de
tamanho em `MAX_DOWNLOAD_GB`. O que foi digitado à mão nunca é sobrescrito; a capa escolhida à mão é mantida.

---

## Thumb animada

1. `ffprobe` lê a duração. A janela útil vai de **5% a 95%** do vídeo.
2. A janela é dividida em 5 faixas e um trecho de **1 s** é sorteado dentro de cada uma (aleatório, sem sobrepor, em ordem).
3. Um único `ffmpeg` junta os trechos: **5 s, sem áudio, 25 fps, na proporção original do vídeo** (lado maior até 1920 px, sem ampliar; vertical 1080×1920 continua vertical, horizontal 1920×1080 continua horizontal — nada é recortado), em loop. A orientação é lida com o `ffprobe` (já com a rotação gravada pelo celular) e gravada em `projects.orientation` (migration 0028), a menos que tenha sido escolhida à mão no painel (`orientation_manual`).
4. Saídas: `thumb.mp4` (H.264 CRF 20, teto 6 Mb/s, `+faststart`), `thumb.webm` (VP9 CRF 31, teto 4 Mb/s), capa `poster.webp` (qualidade 88) + `poster.jpg` (mesmo tamanho da thumb).
5. Tudo vai para o Cloudflare R2 (`media.aquilaoliveira.com`, ver `docs/GUIA-CLOUDFLARE-R2.md`) — ou, sem as chaves do R2, para o bucket `media` do Supabase Storage —, com nome novo a cada geração (sem cache velho).

No site, a thumb toca só quando está visível; quem pede menos movimento no sistema vê a imagem parada.

---

## Otimização e SEO

| Item | Como está |
|---|---|
| Pixels | Clarity, GA4 e Meta só depois da 1ª interação (toque, clique, rolagem, tecla); nunca no `/admin` — `components/Analytics.tsx` |
| Imagens | WebP (metade do peso); fotos fora da tela só carregam ao chegar perto; capa com `fetchpriority="high"` |
| Sem pulos na tela (CLS) | Áreas de imagem com proporção fixa; fontes servidas pelo próprio site (`next/font`) |
| Meta tags | Título, descrição e canonical por página; `/admin` com `noindex` |
| Open Graph | `public/og.jpg` (1200×630) na Home e em Trabalhos; cada projeto usa a própria capa em JPG |
| Schema | `Person` + `WebSite` (Home), `CollectionPage`/`ItemList` (Trabalhos), `CreativeWork` + `BreadcrumbList` (projeto) |
| SEO técnico | `robots.txt` e `sitemap.xml` automáticos; sem cabeçalho `x-powered-by` |

Lighthouse (celular, simulado), desempenho / acessibilidade / boas práticas / SEO:

| Página | Antes | Depois |
|---|---|---|
| Home | 83 / 89 / 100 / 100 · 2,7 MB | **92 / 100 / 100 / 100 · 428 KB** |
| Trabalhos | — | 90 / 100 / 96 / 100 |
| Projeto | — | 97 / 100 / 96 / 100 |

### Checklist de performance (31 itens) — como está no site

| # | Item | Situação |
|---|---|---|
| 01 | Esqueleto de carregamento | ✅ painel (`loading.tsx`); páginas públicas já saem prontas do servidor |
| 02 | Imagens em WebP/AVIF | ✅ WebP |
| 03 | Evitar chamadas duplicadas | ✅ `cache()` em `getPublished` (metadados + página + Schema = 1 consulta) |
| 04 | Debounce em busca | — não há busca no site |
| 05 | Paginar resultados | ✅ lista do painel em páginas de 60 |
| 06 | Estáticos por CDN | ✅ Cloudflare (CDN global) |
| 07 | Tarefas lentas numa fila | ✅ download, FFmpeg e Claude rodam no worker (tabela `jobs`) |
| 08 | Corrigir N+1 | ✅ não há (uma consulta para a lista toda) |
| 09 | Compressão Brotli/Gzip | ✅ automática na Cloudflare |
| 10 | Cache dos dados mais consultados | ✅ páginas em cache e renovadas a cada 60 s (ISR) — dispensa Redis |
| 11 | Remover dependências não usadas | ✅ só 5 dependências, todas usadas |
| 12 | Timeout em APIs externas | ✅ GitHub (8 s), Adobe (15 s), downloads e Frame.io no worker |
| 13 | Transmitir resposta da IA por partes | — a IA roda em segundo plano, sem ninguém esperando na tela |
| 14 | Atualizar a tela sem esperar o servidor | ✅ botões do painel mudam na hora ("Salvando…", "Publicando…") |
| 15 | Lazy loading fora da tela | ✅ fotos e vídeos só carregam perto da tela |
| 16 | Requisições em paralelo | ✅ página do projeto no painel faz 3 consultas juntas |
| 17 | Índices no banco | ✅ `0003_indices.sql` |
| 18 | Rastrear requisições lentas | ✅ registro de cada etapa no painel (`job_logs`) |
| 19 | Servidor perto do banco | ⚙️ o worker roda perto do visitante; o Supabase fica em uma região só (ex.: São Paulo / `sa-east-1`) |
| 20 | Renderizar no servidor/build | ✅ páginas geradas no build e renovadas (ISR) |
| 21 | Scripts de terceiros depois | ✅ pixels só após a 1ª interação |
| 22 | Dividir o JavaScript por página | ✅ automático no Next.js |
| 23 | Virtualizar listas longas | — 51 projetos não precisam (testado: piorou o carregamento sob demanda) |
| 24 | Pedir só as colunas necessárias | ✅ site público lê só as colunas que exibe |
| 25 | Pool de conexões | ✅ Supabase (API REST com pool próprio); worker reaproveita a conexão |
| 26 | Evitar re-render desnecessário | ✅ filtros só escondem/mostram cards, sem redesenhar a grade |
| 27 | Cache dos estáticos no navegador | ✅ `/media/*` e `/_next/static/*` por 1 ano |
| 28 | Distribuir o tráfego | ✅ Cloudflare Workers (rede global) |
| 29 | Fontes no próprio servidor e poucos pesos | ✅ `next/font` (Inter 300/400/500 + Instrument Serif) |
| 30 | Velocidade dos usuários reais | ✅ `WebVitals.tsx` envia LCP/CLS/INP de cada visita ao GA4 e ao Clarity |
| 31 | Testar no celular em rede lenta | ✅ Lighthouse no modo celular, com e sem simulação |

Com limitação real de rede e CPU (em vez da simulação), a Home marcou 98, com a capa aparecendo em 1,7 s.
Para medir de novo: [pagespeed.web.dev](https://pagespeed.web.dev) ou `npx lighthouse https://SEU-SITE --view`.

---

## Segurança

Revisão feita com o método da [security-audit skill da Cloudflare](https://github.com/cloudflare/security-audit-skill)
(modo guia: fronteiras de confiança, quem ataca e qual o resultado). O que está garantido no código:

| Fronteira | Proteção |
|---|---|
| Visitante → banco | RLS: o público só lê projetos **publicados**; filas, logs e tokens não têm acesso público; funções da fila revogadas para `anon` |
| Visitante → painel | Toda página e ação do painel chama `requireAdmin()`: sessão válida **+ e-mail confirmado + (dono em `OWNER_EMAILS`, aprovado em `/admin/operadores` ou em `ADMIN_EMAILS`) e não bloqueado** |
| Internet → webhook | Assinatura HMAC do Frame.io obrigatória, janela de 5 min contra repetição, evento duplicado não cria projeto |
| Login → redirecionamento | Depois do login só volta para páginas do `/admin` (nada de mandar para outro site) |
| Outro site → painel | `X-Frame-Options: DENY` e `frame-ancestors 'none'` (ninguém embute o painel para enganar um clique em "Publicar") |
| Link colado → worker | Só `http(s)`, rede interna recusada **em cada redirecionamento**, limite de tamanho |
| Vídeo de terceiros → FFmpeg | FFmpeg/ffprobe rodam **sem nenhuma chave no ambiente** |
| CI | Actions fixadas por commit (SHA) e permissão só de leitura |
| Geral | `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS; dependências sem vulnerabilidades conhecidas (`npm audit` = 0) |

**Configuração que só você pode garantir** (fora do código):

- Supabase: **cadastro público desligado** e **confirmação de e-mail ligada** (padrão).
- Operadores: senhas fortes; remova de `ADMIN_EMAILS` quem sair da equipe.
- Chaves (`SUPABASE_SERVICE_ROLE_KEY`, Frame.io, Anthropic) só nos painéis da Cloudflare/GitHub, nunca no código ou no chat.
- Risco aceito: links do YouTube/Vimeo são baixados pelo yt-dlp, que segue redirecionamentos por conta própria — só operadores
  (usuários confiáveis) conseguem enviar links.

A skill já está **instalada neste repositório** (`.claude/skills/security-audit`, versão fixada em `skills-lock.json`).
Ao abrir o projeto no Claude Code ela fica disponível automaticamente:

- revisão focada: "revise a segurança do webhook" (modo guia);
- auditoria completa (6 fases, vários agentes, relatórios fora do repositório): "faça uma auditoria de segurança completa deste repositório".

Para atualizar: `npx skills update security-audit`.

## Banco de dados

**`projects`**

| Campo | Uso |
|---|---|
| `status` | `processando` → `rascunho` → `publicado` · ou `falhou` (com `error`) |
| `slug`, `number`, `title`, `client`, `category`, `subgroup`, `role`, `year`, `description` | Ficha do projeto |
| `cover_url` · `clip_mp4_url` · `clip_webm_url` | Capa (WebP) · thumb animada |
| `video_url` | Vídeo do player (YouTube/Vimeo ou arquivo) |
| `thumb_source_url`, `link_info` | Link usado na thumb e dados públicos dele |
| `stills`, `results`, `featured`, `sort_order` | Fotos extras, números, destaque na Home, ordem |
| `suggested_title`, `suggested_description` | Sugestão do Claude (só no painel) |
| `frameio_file_id` (único) e demais `frameio_*` | Origem no Frame.io; impede duplicar |

**`jobs`** — fila do worker (`ingest`, `link`, `thumb`, `suggest`), com status, tentativas e erro.
**`job_logs`** — registro de cada etapa. **`frameio_auth`** — acesso do Frame.io (renovado sozinho).
Segurança (RLS): o público só lê projetos **publicados**; o resto passa pelo servidor com a service role.

---

## Estrutura do código

| Caminho | O que é |
|---|---|
| `app/page.tsx`, `app/trabalhos/`, `app/projeto/[slug]/` | Site público |
| `app/admin/` | Painel: login, redefinir senha, lista, edição e ações (`actions.ts`) |
| `app/api/frameio/` | Webhook e autorização do Frame.io |
| `app/robots.ts`, `app/sitemap.ts` | SEO técnico |
| `components/` | Componentes do site; `components/admin/` do painel |
| `lib/` | Supabase, dados de exemplo, textos, SEO (`site.ts`), assinatura do webhook (`frameio.ts`) |
| `worker/` | `pipeline.py` (fluxo), `thumbs.py` (FFmpeg), `links.py` (download por link), `frameio.py`, `suggest.py` (Claude), `db.py` |
| `supabase/` | Migrações e os 51 projetos |
| R2 `site/` | Fotos, cards e vídeos fixos do site (antes em `public/media/`; ver `docs/GUIA-CLOUDFLARE-R2.md`) |
| `.github/workflows/worker.yml` | Roda o worker |

---

## Variáveis de ambiente

Modelo completo em `.env.example`. **Nunca** coloque chaves no código.

| Variável | Onde | Para quê |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Cloudflare | Site e login |
| `SUPABASE_SERVICE_ROLE_KEY` | Cloudflare + GitHub (secret) | Painel e worker |
| `OWNER_EMAILS` | Cloudflare | E-mail do dono (só ele aprova operadores), separados por vírgula |
| `BRANDFETCH_API_KEY` | Cloudflare | (Opcional) Chave grátis do Brandfetch: “Buscar logo” acha o logo pelo site da marca. Sem ela, só Wikimedia. |
| `BRANDFETCH_CLIENT_ID` | Cloudflare | (Opcional) Client ID do Brandfetch: acha o site da marca pelo nome. |
| `ADMIN_EMAILS` | Cloudflare | Operadores já aprovados (opcional), separados por vírgula |
| `NEXT_PUBLIC_SITE_URL` | Cloudflare | Endereço final (canonical, Open Graph, sitemap) |
| `GITHUB_DISPATCH_TOKEN`, `GITHUB_REPOSITORY` | Cloudflare | Acordar o worker na hora |
| `FRAMEIO_*` | Cloudflare + GitHub | Frame.io (ver passo 4) |
| `ANTHROPIC_API_KEY`, `CLAUDE_MODEL` | GitHub (secret) | Sugestão do Claude |
| `NEXT_PUBLIC_CLARITY_ID`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_META_PIXEL_ID` | Cloudflare | Pixels |
| `WORKER_POLL_SECONDS`, `FRAMEIO_POLL`, `STORE_FULL_VIDEO`, `MAX_DOWNLOAD_GB` | GitHub (variables) | Ajustes do worker |

---

## Testes

```bash
npm test                                           # assinatura do webhook
npm run typecheck                                  # tipos do TypeScript
npm run build                                      # build de produção
python -m unittest worker.tests.test_pipeline -v   # fluxo do worker com banco e Frame.io simulados
```

O teste do worker cobre: rascunho completo sem duplicar, nova thumb, arquivo fora da pasta, erro virando
"falhou", arquivo ainda processando, thumb a partir de link direto, projeto publicado que continua no ar,
link quebrado, link interno bloqueado, redirecionamento para destino bloqueado e nova thumb de projeto por link.

---

## Limitações e pontos a conferir

- **Frame.io V4:** a documentação não pôde ser consultada ao escrever o código. Nome do evento (`file.ready`),
  formato da assinatura do webhook, campos do link de download e URLs da Adobe estão concentrados em
  `lib/frameio.ts` e `worker/frameio.py`, marcados com **CONFERIR**.
- **YouTube:** às vezes pede verificação para servidores em nuvem (GitHub Actions). Se acontecer, o projeto fica
  **falhou** com a mensagem — tente outro link (Vimeo, Drive, arquivo).
- **Links de revisão do Frame.io** não baixam pelo campo de link — use a pasta do Frame.io.
- **Vídeo completo:** por padrão o player usa YouTube/Vimeo; `STORE_FULL_VIDEO=true` guarda o arquivo no
  Storage (vídeos grandes ocupam o plano grátis rápido).
- **Idiomas:** o site novo está só em português.

---

## Próximos passos

1. Configurar Supabase e Cloudflare (passos 1 e 2) e testar o painel com operadores reais.
2. **Entrada por pasta do Google Drive** — subpastas definem a frente, o nome do arquivo vira ano/cliente/título.
3. Credencial do Frame.io (passo 4) e conferência dos pontos marcados com **CONFERIR**.
4. Levar o site novo da branch `next` para a `main` quando aprovado (o worker agendado passa a rodar sozinho).
