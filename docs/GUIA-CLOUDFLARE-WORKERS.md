# Site na Cloudflare Workers (OpenNext)

O site roda na Cloudflare Workers com o adaptador oficial **@opennextjs/cloudflare** (1.21+, suporta Next 16.4+).
A Netlify continua configurada (`netlify.toml`, `@netlify/plugin-nextjs`) até a virada; depois sai.

## Arquivos

| Arquivo | Para quê |
| --- | --- |
| `wrangler.jsonc` | nome do worker, `nodejs_compat`, arquivos estáticos e as ligações (R2, D1, Durable Object, Images) |
| `open-next.config.ts` | como o cache do Next (ISR e `revalidatePath`) é guardado na Cloudflare |
| `public/_headers` | `/_next/static/*` com cache de 1 ano (arquivos com hash no nome) |
| `.dev.vars` | (não vai para o Git) variáveis só do preview local |

Scripts (`npm run …`):

- `preview` — build do OpenNext + servidor local **workerd** (o mesmo motor da Cloudflare) em http://localhost:8787
- `deploy` — build + publica o worker
- `upload` — build + sobe uma versão sem ativá-la (para testar antes)
- `cf-typegen` — gera `cloudflare-env.d.ts` com os tipos das ligações
- `cf:build` — só o build do OpenNext (pasta `.open-next/`)

`npm run build` continua sendo o `next build` puro (é o que a Netlify usa).

## Variáveis de ambiente

O build do OpenNext **embute no worker** o conteúdo de `.env`, `.env.production` e `.env.local` que estiverem na pasta.
As `NEXT_PUBLIC_*` são fixadas no build (vão para o JavaScript do navegador), então precisam existir **na hora do build**.

- **Preview local**: basta ter `.env.local` na pasta (copiado à mão; nunca no Git).
- **Produção (Workers Builds, ligado ao GitHub)**: não existe `.env.local`. Cadastre:
  - em *Settings → Build → Variables*: as `NEXT_PUBLIC_*` (URL e chave anon do Supabase, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_MEDIA_URL`, pixels);
  - em *Settings → Variables and Secrets* do worker (ou `npx wrangler secret put NOME`): as secretas de servidor —
    `SUPABASE_SERVICE_ROLE_KEY`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `FRAMEIO_CLIENT_ID`,
    `FRAMEIO_CLIENT_SECRET`, `FRAMEIO_WEBHOOK_SECRET`, `GITHUB_DISPATCH_TOKEN`, `ANTHROPIC_API_KEY`;
    e as não secretas (podem ser "text"): `ADMIN_EMAILS`, `SUPABASE_BUCKET`, `R2_BUCKET`, `MEDIA_PUBLIC_URL`,
    `FRAMEIO_*` restantes, `GITHUB_REPOSITORY`, `CLAUDE_MODEL`.
  - Também repita as `NEXT_PUBLIC_*` como variáveis do worker (o servidor também as lê).
- Um deploy feito do seu PC com `.env.local` na pasta leva essas chaves **dentro do código do worker**
  (não fica público, mas qualquer pessoa com acesso à conta Cloudflare as vê). Para o endereço de teste é aceitável;
  em produção prefira Workers Builds + secrets.

## Cache (ISR e revalidatePath)

As páginas públicas usam `export const revalidate = 60` e o painel chama `revalidatePath()` ao salvar.
Na Cloudflare isso precisa de três peças (todas no plano **Free**):

| Peça | Recurso | Ligação |
| --- | --- | --- |
| Cache das páginas | R2, bucket **`aquilaoliveira-next-cache`** (só cache — nunca o `aquila-media`) | `NEXT_INC_CACHE_R2_BUCKET` |
| `revalidatePath` / `revalidateTag` | D1, banco **`aquilaoliveira-next-tag-cache`** (tabela `revalidations`, criada sozinha pelo `deploy`) | `NEXT_TAG_CACHE_D1` |
| Fila do ISR (refaz a página vencida em segundo plano) | Durable Object `DOQueueHandler` com SQLite | `NEXT_CACHE_DO_QUEUE` + `WORKER_SELF_REFERENCE` |

Criar uma vez (precisa do `npx wrangler login`):

```
npx wrangler r2 bucket create aquilaoliveira-next-cache
npx wrangler d1 create aquilaoliveira-next-tag-cache   # já criado em 15/12/2026 (id no wrangler.jsonc)
```

O segundo comando mostra o `database_id`: copie para `d1_databases[0].database_id` no `wrangler.jsonc`
(no lugar dos zeros). O Durable Object é criado pelo próprio deploy (bloco `migrations`).

### Deploy a partir do Windows

`npm run deploy` (OpenNext) primeiro envia o cache inicial das páginas para o R2 por um worker temporário.
No Windows esse envio fica dando "Failed to send request to R2 worker … timeout" (o OpenNext avisa que o Windows
não é totalmente suportado). Contorno usado em 15/12/2026 — publica sem o cache inicial; cada página é gerada
e guardada no R2 no primeiro acesso:

```
npm run cf:build
$env:OPEN_NEXT_DEPLOY="true"; npx wrangler deploy; Remove-Item Env:OPEN_NEXT_DEPLOY
```

(`OPEN_NEXT_DEPLOY` impede o wrangler de repassar o comando ao OpenNext.) Nesse caminho a tabela do D1 não é
criada sozinha; crie uma vez:

```
npx wrangler d1 execute aquilaoliveira-next-tag-cache --remote --command "CREATE TABLE IF NOT EXISTS revalidations (tag TEXT NOT NULL, revalidatedAt INTEGER NOT NULL, stale INTEGER, expire INTEGER default NULL, UNIQUE(tag) ON CONFLICT REPLACE);"
```

### Deploy automático (Workers Builds)

Cada merge no `main` publica o site. Em *Workers & Pages → aquilaoliveira-site → Settings → Builds → Connect*:

| Campo | Valor |
|---|---|
| Repositório / branch | `aquilaolvr/aquilaoliveira-site` / `main` |
| Build command | `npx opennextjs-cloudflare build` |
| Deploy command | `OPEN_NEXT_DEPLOY=true npx wrangler deploy` |
| Builds de outros branches (preview) | desligado |
| Build variables | as `NEXT_PUBLIC_*` |

- O deploy command não é o `opennextjs-cloudflare deploy` porque ele também mexe na tabela do D1, e o token que o
  Workers Builds cria sozinho não tem permissão de D1. A tabela já existe; o cache é gerado no primeiro acesso.
- Limites do plano Paid (dez/2026): 6.000 minutos de build por mês (depois, US$ 0,005 por minuto), 6 builds ao mesmo
  tempo e até 20 minutos cada. Não há limite de número de deploys.

Para apagar o cache inteiro (ex.: depois de mudar muito o layout), esvazie o bucket `aquilaoliveira-next-cache` no painel;
cada deploy grava o cache novo com o id do build, então deploys não misturam páginas antigas.

## `proxy.ts` (sessão do painel)

O `proxy.ts` (renova os cookies do Supabase em `/admin/*` e respeita o cookie `op-lembrar` do "manter conectado")
**funciona** no OpenNext 1.21 (suporte a middleware Node.js, marcado como experimental — o build avisa).
O problema da issue #1277 foi corrigido em ago/2026. Não foi preciso mudar nada.
Plano B se um dia quebrar: as ações e páginas do painel já usam `sessionClient()` (`lib/supabase/server.ts`),
que também grava os cookies renovados em Server Actions; dá para remover o `proxy.ts` sem perder o login,
só a renovação passa a acontecer na próxima ação em vez de em cada página.

## Imagens (`next/image`)

Usa a ligação **Cloudflare Images** (`"images": { "binding": "IMAGES" }`): o worker baixa a foto do R2
(`media.aquilaoliveira.com`), redimensiona e converte para AVIF/WebP — como a Netlify fazia.

- Grátis: **5.000 transformações únicas por mês** (mesma foto + mesma largura + mesmo formato conta uma vez).
  No plano Free, passando disso a Cloudflare **não cobra**: as transformações novas falham (erro 9422) até o mês virar.
  Com Workers Paid: US$ 0,50 por 1.000 transformações únicas acima das 5.000.
- `minimumCacheTTL` não é usado aqui; o navegador guarda as imagens por 1 ano (`immutable`).
- Alternativas: tirar a ligação `IMAGES` do `wrangler.jsonc` → o worker entrega a foto original, sem custo e sem
  limite, porém mais pesada; ou `images.unoptimized: true` no `next.config.ts` (o navegador baixa direto do R2).

## Tamanho e plano

Medido com `npx wrangler deploy --dry-run` (dez/2026): **10,3 MiB descompactado / 2,1 MiB gzip**, 62 arquivos estáticos (2,1 MB).

Limites atuais da Cloudflare: worker até 64 MiB descompactado (Free e Paid); arquivos estáticos até 25 MiB cada,
20.000 arquivos no Free. A mídia (vídeos/fotos) já está no R2, fora do worker.

O que pode exigir **Workers Paid (US$ 5/mês)**: o Free dá **10 ms de CPU por pedido** e 100.000 pedidos/dia.
Páginas servidas do cache gastam pouco, mas montar uma página (ISR a cada minuto, painel, `/previa`, Frame.io)
pode passar disso de vez em quando → erro 1102. A conta já está no **Workers Paid** (dez/2026): 30 s de CPU por pedido.

## Preview local

```
npm run preview
```

Abre em http://localhost:8787. Precisa de `.env.local` na pasta. R2, D1 e Durable Object são simulados localmente
(pasta `.wrangler/`), nada é enviado à conta.
