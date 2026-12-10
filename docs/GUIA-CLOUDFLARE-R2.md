# Mídia no Cloudflare R2 — passo a passo

O que muda: thumbs animadas, capas e fotos passam a ficar no **Cloudflare R2** e são servidas por
**`https://media.aquilaoliveira.com`**. O R2 não cobra tráfego (só armazenamento acima de 10 GB/mês), então dá para
subir a qualidade: as thumbs agora saem em **1920×1080**.

Enquanto você não terminar estes passos, **nada muda no ar**: o worker continua mandando para o Supabase Storage e
o site continua usando `public/media`.

> Você faz os passos na Cloudflare, no GitHub e na Netlify (contas e chaves são suas). O código já está pronto.

---

## 1. Criar o bucket

1. Entre em <https://dash.cloudflare.com> → menu lateral **R2 Object Storage**.
   - Na primeira vez a Cloudflare pede para ativar o R2 (pede um cartão, mas o plano grátis cobre 10 GB, 1 milhão de
     gravações e 10 milhões de leituras por mês; tráfego de saída é sempre grátis).
2. **Create bucket** → nome: `aquila-media` → localização: *Automatic* → **Create bucket**.
3. **Não** ative o endereço público `r2.dev` (ele é limitado e só serve para testes). Vamos usar o domínio próprio.

## 2. Ligar o domínio `media.aquilaoliveira.com`

1. No bucket `aquila-media` → aba **Settings** → **Custom Domains** → **Connect Domain**.
2. Digite `media.aquilaoliveira.com` → **Continue** → **Connect Domain**.
   Como o DNS do domínio já está na Cloudflare, ela cria o registro sozinha.
3. Espere o status ficar **Active** (normalmente 1–5 minutos).

## 3. Permitir o uso da mídia pelo site (CORS)

O carrossel 3D da home e a ferramenta "quadro do vídeo" do painel leem os pixels das imagens/vídeos, e o painel
envia arquivos direto do navegador para o R2; para isso o navegador exige CORS.

1. No bucket → **Settings** → **CORS Policy** → **Add CORS policy** (ou **Edit**).
2. Cole e salve:

```json
[
  {
    "AllowedOrigins": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 86400
  },
  {
    "AllowedOrigins": ["https://aquilaoliveira.com", "https://www.aquilaoliveira.com", "https://golden-cuchufli-435f18.netlify.app", "https://next--golden-cuchufli-435f18.netlify.app", "http://localhost:3000"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["content-type", "cache-control"],
    "MaxAgeSeconds": 86400
  }
]
```

(A primeira regra é leitura de mídia pública: liberar para qualquer origem não expõe nada. A segunda deixa o painel
enviar arquivos; o envio só funciona com um link assinado de 10 minutos que o servidor gera depois de checar o login.
Se testar o painel numa prévia da Netlify, acrescente o endereço dela em `AllowedOrigins` da segunda regra.)

## 4. Cache (opcional, recomendado)

Os arquivos sobem com `Cache-Control: public, max-age=31536000, immutable` (1 ano; os nomes nunca se repetem).
Para garantir que a Cloudflare guarde tudo na borda, inclusive os vídeos:

1. No painel do domínio **aquilaoliveira.com** → **Caching** → **Cache Rules** → **Create rule**.
2. Nome: `Mídia R2`. Condição: **Hostname** *equals* `media.aquilaoliveira.com`.
3. Ação: **Eligible for cache**. Edge TTL: **Use cache-control header if present**. **Deploy**.

## 5. Criar a chave (token) restrita ao bucket

1. **R2 Object Storage** → **Manage API tokens** (ou *API* → *Manage API Tokens*) → **Create API token**
   (tipo *Account API token* / *User API token*, tanto faz).
2. Nome: `worker-site`.
3. Permissões: **Object Read & Write**.
4. **Specify bucket(s)** → só `aquila-media`.
5. TTL: *Forever* (ou o prazo que preferir; quando vencer, o worker volta a falhar no upload até trocar a chave).
6. **Create API Token**. A tela mostra **uma única vez**:
   - **Access Key ID**
   - **Secret Access Key**
   - o endpoint `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` → o trecho `<ACCOUNT_ID>` é o seu **Account ID**
     (também aparece na página inicial do R2, à direita).

   Guarde os três num lugar seguro (gerenciador de senhas). Não mande por e-mail nem cole em chat.

## 6. Colar as chaves no GitHub (worker)

No repositório → **Settings** → **Secrets and variables** → **Actions**:

| Aba | Nome | Valor |
|---|---|---|
| Secrets | `R2_ACCOUNT_ID` | Account ID |
| Secrets | `R2_ACCESS_KEY_ID` | Access Key ID |
| Secrets | `R2_SECRET_ACCESS_KEY` | Secret Access Key |
| Variables (opcional) | `R2_BUCKET` | `aquila-media` (vazio = `aquila-media`) |
| Variables (opcional) | `MEDIA_PUBLIC_URL` | `https://media.aquilaoliveira.com` (vazio = esse mesmo) |

A partir da próxima rodada, toda thumb nova vai para o R2. Para conferir: gere uma thumb nova no painel; o endereço
do vídeo deve começar com `https://media.aquilaoliveira.com/projects/…`.

## 7. Migrar a mídia que já existe

Roda no seu computador, na pasta do projeto (Python 3.12+, `pip install -r worker/requirements.txt`).

1. Crie (ou complete) o arquivo `.env.local` na raiz do projeto — ele nunca vai para o GitHub:

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=...
   R2_ACCOUNT_ID=...
   R2_ACCESS_KEY_ID=...
   R2_SECRET_ACCESS_KEY=...
   ```

2. **Simulação** (não envia nem altera nada; mostra quantos arquivos e quais projetos mudariam):

   ```powershell
   python scripts/migrate-media-r2.py
   ```

3. Se estiver tudo certo, **de verdade**:

   ```powershell
   python scripts/migrate-media-r2.py --executar
   ```

   - Copia `public/media/…` para `media.aquilaoliveira.com/site/…` e o bucket do Supabase para `media.aquilaoliveira.com/…`.
   - Troca as URLs no banco (projetos, fotos, logos) só quando o arquivo já está no R2.
   - Salva os valores antigos em `migracao-r2-AAAAMMDD-HHMMSS.json` (guarde até conferir o site).
   - Pode rodar de novo quantas vezes quiser: o que já está no R2 é pulado. Só é preciso rodar de novo se algo foi
     enviado pelo painel antes do passo 8 (com as chaves na Netlify, o painel já envia para o R2).

4. Para desfazer a troca no banco: `python scripts/migrate-media-r2.py --reverter migracao-r2-AAAAMMDD-HHMMSS.json`.

## 8. Ligar no site (Netlify)

1. Netlify → site → **Site configuration** → **Environment variables** → **Add a variable**:
   `NEXT_PUBLIC_MEDIA_URL` = `https://media.aquilaoliveira.com` (todos os contextos).
2. Para o **painel** enviar fotos, logos, capas e clipes direto para o R2, adicione também (marque como secretas,
   contexto **Production**; as mesmas do passo 5):
   - `R2_ACCOUNT_ID`
   - `R2_ACCESS_KEY_ID`
   - `R2_SECRET_ACCESS_KEY`
   - `R2_BUCKET` = `aquila-media` (opcional; é o padrão)

   Sem elas o painel continua funcionando, mas envia para o Supabase Storage. As chaves ficam só no servidor: o
   navegador recebe apenas um link assinado de uso curto para cada arquivo.
3. **Deploys** → **Trigger deploy** → **Deploy site**.

Com `NEXT_PUBLIC_MEDIA_URL`, os arquivos fixos do código (abertura, sobre, mídia kit, login) passam a vir do R2. As imagens continuam passando pelo otimizador do
Next/Netlify (redimensiona e converte para AVIF/WebP); os vídeos vão direto do R2 para o visitante.

Para testar no seu computador, coloque a mesma linha no `.env.local`.

## 9. Conferir e só então tirar `public/media` do repositório

Abra a home, `/projetos`, alguns projetos, `/sobre`, `/midia-kit` e o carrossel 3D. No navegador (F12 → Rede), vídeos
e imagens devem vir de `media.aquilaoliveira.com` (imagens otimizadas aparecem como `/_next/image?url=https://media…`).

Com tudo certo, peça para remover `public/media` do repositório (≈120 MB). Depois disso, qualquer endereço antigo
`/media/…` passa a redirecionar automaticamente para o R2 (`next.config.ts`).

**Feito em 10/12/2026.** Os 368 arquivos foram conferidos no R2 antes. Para pôr um arquivo fixo novo no site, suba no
bucket em `site/<pasta>/<arquivo>` e use `/media/<pasta>/<arquivo>` no código. Para recuperar a pasta antiga:
`git checkout 330d9b6 -- public/media`.

Opcional: `python scripts/migrate-media-r2.py --executar --repo` troca também os endereços em
`lib/seed-projects.json` e `supabase/seed.sql` (dados de exemplo usados sem banco).

---

## Voltar atrás

- Worker: apague os secrets `R2_*` no GitHub → volta a enviar para o Supabase Storage.
- Painel: apague as variáveis `R2_*` na Netlify e refaça o deploy → volta a enviar para o Supabase Storage.
- Site: apague `NEXT_PUBLIC_MEDIA_URL` na Netlify e refaça o deploy → volta a usar `public/media` (enquanto ela existir).
- Banco: `--reverter` com o arquivo de backup (passo 7).

## Qualidade e tamanho (medido)

Trecho de 5 s, antes (1280×720, CRF 26, teto 2 Mb/s, WebP 78) × agora (1920×1080, CRF 20, teto 6 Mb/s, WebP 88):

| Fonte | MP4 | WebM | Capa WebP |
|---|---|---|---|
| Filmagem real (aftermovie da Festa Literária) | 0,9 MB → 3,0 MB | 0,95 MB → 1,8 MB | 92 KB → 186 KB |
| Pior caso: 1080p com muito grão (sintético) | 1,3 MB → 4,1 MB | 1,1 MB → 2,8 MB | 86 KB → 574 KB |

Os vídeos dos cards só baixam quando tocam (`preload="none"`), mas cada thumb que toca agora pesa ~3× mais. Sem custo
de tráfego no R2; no 4G do visitante, demora um pouco mais para começar.
