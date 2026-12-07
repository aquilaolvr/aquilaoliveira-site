# aquilaoliveira.com

Site do portfólio de Áquila Oliveira — Diretor Audiovisual · Artista Visual · Gestor de Operações Criativas.

Feito com **Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui**. O build gera um
**site 100% estático** (pasta `out/`), que roda em qualquer hospedagem — não precisa de Node no servidor.

## Comandos

```bash
npm install        # uma vez
npm run dev        # desenvolvimento em http://localhost:3000
npm run build      # gera a pasta out/ para publicar
npm run preview    # serve a pasta out/ localmente para conferir
```

## Publicar na hospedagem

1. `npm run build`
2. Envie **o conteúdo** da pasta `out/` para a raiz pública do domínio (ex.: `public_html/`) por FTP / gerenciador de arquivos.
3. O arquivo `.htaccess` já vai junto (força HTTPS, tira o `www`, página 404 e cache). Em servidores que não são Apache ele é ignorado.

## Onde editar

| O quê | Arquivo |
| --- | --- |
| **Projetos** (os 51), categorias, faixa "Em cena", trajetória, clientes | `src/data/projetos.ts` |
| Textos PT / EN | `src/data/textos.ts` |
| E-mail, WhatsApp e redes sociais | `src/data/contato.ts` |
| Fotos | `public/images/` |
| Loops das thumbs (mp4 sem som, ~3–7 s, 640×360) | `public/video/` |

Para pôr o vídeo de um projeto, coloque o link do YouTube no campo `youtube` do projeto.

## Estrutura

```
src/
  app/                      rotas (cada uma vira um .html no build)
    page.tsx                Home
    trabalhos/page.tsx      Trabalhos (filtros)
    projeto/[id]/page.tsx   uma página por projeto
    globals.css             tema (tokens shadcn) + estilos e animações do site
  components/
    ui/                     componentes shadcn/ui (Button, Sheet, ToggleGroup, Separator)
    site/                   componentes do site (cabeçalho, transição, mídia, cards…)
      home/                 seções da Home (capa, manifesto, destaques, em cena, sobre…)
  data/                     conteúdo editável
  lib/                      idioma (i18n), revelação ao rolar, utilitários
public/                     imagens, vídeos, data/resultados.json, .htaccess
scripts/youtube-resultados.mts   busca números do YouTube (GitHub Actions, todo dia)
scripts/sincronizar-projetos.mts preenche projetos a partir do Notion / banco SQL
dados/                           exportação do banco (fora do Git) e modelo exemplo.sql
```

## Animações

Todas as animações do site original foram mantidas: fade para preto entre páginas, capa cinemascope
com o nome subindo, manifesto que acende palavra por palavra, revelação com cortina ao rolar,
galerias com crossfade e deslize lento, thumbs em vídeo que tocam só quando aparecem, faixa
"Em cena" e marquee de clientes em loop, cursor "Ver projeto", barra de progresso e números que
contam do zero. Quem pede "reduzir movimento" no sistema vê tudo parado.

## Projetos automáticos (Notion ou banco SQL)

`npm run projetos` (ou o workflow `.github/workflows/projetos.yml`, todo dia) lê seus projetos e
preenche o site sozinho — sem precisar mexer em `projetos.ts`:

1. **Fonte** — a primeira que existir:
   - **Notion** (recomendado, funciona sozinho no GitHub): o banco "RELATÓRIO PROJETOS 2026"
     (ID `2fd0061594cf80bdbc8dc8a41e19ee3d`). Crie uma integração em notion.so/my-integrations,
     conecte o banco a ela (••• → Conexões) e salve `NOTION_TOKEN` e `NOTION_DATABASE_ID` nos secrets do GitHub.
     **Só vai pro site o que tiver "Publicar no site" marcado** — o resto do banco (valores, custos,
     descrição, demandas internas) nunca é lido para o site. Colunas do site no banco: Título no site,
     Cliente no site, Função no site, Frente no site, YouTube, Capa, Destaque na Home (todas opcionais;
     vazias usam Título de demanda, Cliente, Tipo de serviço e Data de início) e "Fila do site", que o
     robô preenche com "Operador: subir" ou "No site" (o seu Status não é tocado).
   - **Arquivo do banco**: exporte como `dados/projetos.sql` (INSERTs do MySQL/phpMyAdmin/SQLite) ou
     `dados/projetos.db` (SQLite) e rode `npm run projetos` no seu computador. Esses arquivos ficam
     fora do Git porque o repositório é público. Modelo de colunas em `dados/exemplo.sql`.
2. **Colunas aceitas** (com ou sem acento): `titulo`, `cliente`, `categoria`, `tipo`, `funcao`, `funcao_en`,
   `ano`, `youtube`, `arquivo` (caminho do vídeo no seu PC/servidor), `capa`, `destaque`, `publicar`,
   `status`, `slug`, `numero`, `views`, `alcance`, `curtidas`, `fonte`. Só o título é obrigatório —
   endereço, número do portfólio e categoria são deduzidos. `status` = rascunho/privado não publica.
3. **Vídeos identificados sozinhos** — com a variável `YOUTUBE_CHANNEL_ID` (e o `YOUTUBE_API_KEY`), o
   script procura no seu canal um vídeo com o mesmo título de cada projeto sem vídeo e já liga.
   Capa: usa a coluna `capa` ou baixa a thumb do YouTube para `public/images/auto/`. Loop: se existir
   `public/video/<id>.mp4`, liga sozinho.
4. **Fila do operador** — `FILA-OPERADOR.md` lista o que falta subir (vídeo com o caminho do arquivo,
   capa, loop dos destaques) e os vídeos achados no canal para conferir. No GitHub ela vira a issue
   "Fila do operador" (com a variável `OPERADOR_GITHUB`, o operador é marcado e recebe por e-mail).
   No Notion, a coluna `Fila do site` vira "Operador: subir" ou "No site", e o link achado no canal vai para `YouTube`.

O resultado vai para `src/data/projetos-auto.json`. O que está escrito à mão em `projetos.ts` sempre ganha.
Custo: zero (Node sem pacotes, API grátis do Notion, ~1 unidade de cota do YouTube por 50 vídeos).

## Resultados do YouTube

`.github/workflows/resultados.yml` roda todo dia e atualiza `public/data/resultados.json`
(precisa do secret `YOUTUBE_API_KEY` no GitHub). Números colocados à mão no campo
`resultados` do projeto têm prioridade. O JSON é lido pelo navegador, então basta reenviar
esse arquivo para atualizar os números sem refazer o build.
