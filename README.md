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
```

## Animações

Todas as animações do site original foram mantidas: fade para preto entre páginas, capa cinemascope
com o nome subindo, manifesto que acende palavra por palavra, revelação com cortina ao rolar,
galerias com crossfade e deslize lento, thumbs em vídeo que tocam só quando aparecem, faixa
"Em cena" e marquee de clientes em loop, cursor "Ver projeto", barra de progresso e números que
contam do zero. Quem pede "reduzir movimento" no sistema vê tudo parado.

## Resultados do YouTube

`.github/workflows/resultados.yml` roda todo dia e atualiza `public/data/resultados.json`
(precisa do secret `YOUTUBE_API_KEY` no GitHub). Números colocados à mão no campo
`resultados` do projeto têm prioridade. O JSON é lido pelo navegador, então basta reenviar
esse arquivo para atualizar os números sem refazer o build.
