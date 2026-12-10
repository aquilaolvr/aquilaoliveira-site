# Prompt para a IA do Notion — Roadmap do site aquilaoliveira.com

> **Como usar:** copie tudo abaixo da linha e cole na IA do Notion (numa página nova em branco ou em "Ask AI").

---

Crie uma página chamada **"Roadmap — Atualização do site aquilaoliveira.com"** com ícone 🎬 e capa escura.

Estrutura da página:

1. Um **callout** no topo com o resumo (texto abaixo).
2. Uma **database em tabela** chamada **"Etapas do site"**, com as propriedades:
   - **Etapa** (título)
   - **Status** (status): `✅ Feito`, `🔧 Feito — falta configurar/testar`, `⏳ A fazer`
   - **Fase** (select): `1. Site estático`, `2. Next.js + painel`, `3. Site novo no ar`, `4. Conteúdo`, `5. Painel avançado`, `6. Mídia e infraestrutura`, `7. Próximos passos`
   - **Área** (multi-select): `Site público`, `Painel`, `Worker/automação`, `Banco (Supabase)`, `Infra/DNS`, `Performance`, `Segurança`, `Conteúdo`
   - **Tipo** (select): `Tela`, `Funcionalidade`, `Configuração manual`, `Conteúdo`
   - **Tela/rota** (texto)
   - **Data** (data)
   - **Quem faz** (select): `Código (Claude)`, `Áquila (manual)`
   - **Observações** (texto)
3. Três **visões** da database: **Quadro** (board) agrupado por Status; **Linha do tempo** por Data; **Telas** = tabela filtrada por Tipo = `Tela`, agrupada por Status.
4. Abaixo da database, uma seção **"Mapa de telas"** com duas listas de tarefas (to-do): telas prontas marcadas ✔ e telas que faltam desmarcadas (listas no final deste texto).
5. Uma seção **"Decisões já tomadas"** em tabela simples (no final).

Preencha a database com TODAS as linhas abaixo, exatamente com esses valores.

## Texto do callout

Site novo do portfólio do Áquila Oliveira em **Next.js 16 + Supabase + worker em Python**, hospedado na **Netlify**, DNS e mídia na **Cloudflare (R2: media.aquilaoliveira.com)**. O site novo já está na `main` (PR #9 de 10/12/2026). Fluxo: o vídeo entra (link ou Frame.io) → o worker gera a thumb animada e cria um rascunho → o operador revisa no painel → publica. Este roadmap reúne tudo que foi feito de 11/11 a 10/12/2026 e o que ainda falta.

## Linhas da database "Etapas do site"

| Etapa | Status | Fase | Área | Tipo | Tela/rota | Data | Quem faz | Observações |
|---|---|---|---|---|---|---|---|---|
| Site estático do portfólio: Home, Trabalhos e páginas de projeto | ✅ Feito | 1. Site estático | Site público | Tela | / | 2026-11-11 | Código (Claude) | Primeira versão, substituída pelo site novo |
| Capa cinemascope, galerias animadas, faixa "Em cena" e fotos que levam ao projeto | ✅ Feito | 1. Site estático | Site público | Funcionalidade | / | 2026-11-13 | Código (Claude) | |
| Portfólio 2014–2026: 51 projetos em 4 frentes, cards do PDF, fotos de set, trajetória e WhatsApp | ✅ Feito | 1. Site estático | Conteúdo | Conteúdo | | 2026-11-14 | Código (Claude) | |
| Seção Resultados nos projetos + busca diária de números do YouTube | ✅ Feito | 1. Site estático | Site público, Worker/automação | Funcionalidade | /projeto/[slug] | 2026-11-14 | Código (Claude) | |
| Site novo em Next.js + Supabase com entrada automática pelo Frame.io | ✅ Feito | 2. Next.js + painel | Site público, Banco (Supabase), Worker/automação | Funcionalidade | | 2026-11-17 | Código (Claude) | Base de tudo |
| Tela de login dos operadores (mostrar senha, Caps Lock, lembra e-mail) | ✅ Feito | 2. Next.js + painel | Painel | Tela | /admin/login | 2026-11-26 | Código (Claude) | |
| Recuperar senha ("Esqueci a senha") e redefinir | ✅ Feito | 2. Next.js + painel | Painel | Tela | /admin/redefinir | 2026-11-26 | Código (Claude) | |
| Thumb automática a partir de link (YouTube, Vimeo, Drive, Dropbox, .mp4) | ✅ Feito | 2. Next.js + painel | Worker/automação | Funcionalidade | /admin | 2026-11-26 | Código (Claude) | Thumbs hoje em 1080p |
| Otimização: WebP/AVIF, carregamento sob demanda, meta tags, Open Graph, Schema, pixels após 1ª interação | ✅ Feito | 2. Next.js + painel | Performance | Funcionalidade | | 2026-11-26 | Código (Claude) | |
| Performance do banco: consultas enxutas, índices, painel paginado, Web Vitals | ✅ Feito | 2. Next.js + painel | Performance, Banco (Supabase) | Funcionalidade | | 2026-11-26 | Código (Claude) | |
| Segurança: Next 16 sem vulnerabilidades, cabeçalhos, redirecionamento seguro, Actions fixadas | ✅ Feito | 2. Next.js + painel | Segurança | Funcionalidade | | 2026-11-28 | Código (Claude) | |
| Versão 2 (visual inspirado na ZERO), WarpCarousel 3D e lista de projetos com vídeo | ✅ Feito | 2. Next.js + painel | Site público | Tela | / | 2026-12-01 | Código (Claude) | /v2 redireciona para / |
| Netlify com o adaptador oficial do Next.js | ✅ Feito | 2. Next.js + painel | Infra/DNS | Configuração manual | | 2026-12-01 | Código (Claude) | |
| Home nova (v2 vira a home) | ✅ Feito | 3. Site novo no ar | Site público | Tela | / | 2026-12-07 | Código (Claude) | |
| Página Sobre (trajetória, fotos, mídia kit incorporado) | ✅ Feito | 3. Site novo no ar | Site público | Tela | /sobre | 2026-12-07 | Código (Claude) | |
| Página do projeto redesenhada (vídeo no topo começando sem som) | ✅ Feito | 3. Site novo no ar | Site público | Tela | /projeto/[slug] | 2026-12-09 | Código (Claude) | |
| Rodapé e página 404 comuns | ✅ Feito | 3. Site novo no ar | Site público | Tela | 404 | 2026-12-07 | Código (Claude) | |
| Mídia kit em link fechado (fora do menu, sitemap e Google) | ✅ Feito | 3. Site novo no ar | Site público | Tela | /midia-kit | 2026-12-07 | Código (Claude) | Substituiu /portfolio |
| Rádio Áquila (playlist R&B/hip-hop/neo soul, botão do alto-falante, volume 77%) | ✅ Feito | 3. Site novo no ar | Site público | Funcionalidade | todas | 2026-12-08 | Código (Claude) | Trilhas próprias ficam para depois |
| "Primeiro acesso" no login do operador | ✅ Feito | 3. Site novo no ar | Painel | Funcionalidade | /admin/login | 2026-12-07 | Código (Claude) | |
| Site novo publicado na main (PR #2) | ✅ Feito | 3. Site novo no ar | Infra/DNS | Funcionalidade | | 2026-12-07 | Código (Claude) | |
| Novos projetos: AFROPUNK, SESI Escola de Heróis, FLAN Infantojuvenil, Mosaico Baiano, O Encontro 2026 | ✅ Feito | 4. Conteúdo | Conteúdo | Conteúdo | | 2026-12-07 | Código (Claude) | |
| Importar a base de projetos (172 rascunhos com dados extras) | ✅ Feito | 4. Conteúdo | Banco (Supabase), Conteúdo | Conteúdo | | 2026-12-08 | Código (Claude) | Rascunhos ainda precisam de revisão |
| CI: typecheck, testes e build + testes do worker | ✅ Feito | 2. Next.js + painel | Segurança | Funcionalidade | | 2026-12-08 | Código (Claude) | |
| Aprovação de operadores pelo painel (OWNER_EMAILS + tabela operators) | ✅ Feito | 5. Painel avançado | Painel, Segurança | Tela | /admin/operadores | 2026-12-08 | Código (Claude) | |
| Lista de projetos com busca, filtro e etiqueta "SEM PROJETO FINAL" | ✅ Feito | 5. Painel avançado | Painel | Tela | /admin | 2026-12-08 | Código (Claude) | |
| Editor do projeto em blocos (checklist, projeto final, mídia, textos, info interna) | ✅ Feito | 5. Painel avançado | Painel | Tela | /admin/projetos/[id] | 2026-12-08 | Código (Claude) | |
| Pré-visualização do projeto antes de publicar | ✅ Feito | 5. Painel avançado | Painel, Site público | Tela | /previa/[id] | 2026-12-08 | Código (Claude) | |
| Ficha técnica na página pública do projeto | ✅ Feito | 5. Painel avançado | Site público | Funcionalidade | /projeto/[slug] | 2026-12-08 | Código (Claude) | |
| Higienização dos nomes (títulos e clientes) com revisão | ✅ Feito | 5. Painel avançado | Painel | Tela | /admin/higienizacao | 2026-12-08 | Código (Claude) | |
| Marcas: tabela com logo, busca automática e faixa de logos animada | ✅ Feito | 5. Painel avançado | Painel, Site público | Tela | /admin/marcas | 2026-12-08 | Código (Claude) | Logos em todas as páginas desde 09/12 |
| Portfólio 2026: Sobre, trajetória e dados atualizados; fotos novas do PDF | ✅ Feito | 4. Conteúdo | Conteúdo | Conteúdo | /sobre | 2026-12-08 | Código (Claude) | |
| Página de Projetos: abertura "memórias", acervo com filtros e selecionados em vídeo | ✅ Feito | 3. Site novo no ar | Site público | Tela | /projetos | 2026-12-09 | Código (Claude) | /trabalhos redireciona para /projetos |
| Dashboard do painel (publicados, views por plataforma, Instagram views × curtidas) | ✅ Feito | 5. Painel avançado | Painel, Worker/automação | Tela | /admin/dashboard | 2026-12-09 | Código (Claude) | Worker atualiza 1x por dia |
| Fotos em lote no painel e galeria com fotos dos projetos | ✅ Feito | 5. Painel avançado | Painel | Tela | /admin/fotos | 2026-12-09 | Código (Claude) | |
| Aba "Sobre mim" na borda que aparece no contato | ✅ Feito | 3. Site novo no ar | Site público | Funcionalidade | / | 2026-12-09 | Código (Claude) | |
| Mídia no Cloudflare R2 (media.aquilaoliveira.com) e painel enviando para o R2 | ✅ Feito | 6. Mídia e infraestrutura | Infra/DNS | Funcionalidade | | 2026-12-09 | Código (Claude) | public/media saiu do repositório em 10/12 |
| Case Festival de Verão 2022–2024 (42 Polegadas, Gamboa, Bahia Eventos) | ✅ Feito | 4. Conteúdo | Conteúdo | Conteúdo | /projeto/[slug] | 2026-12-10 | Código (Claude) | |
| Editor: cliente, agência e produtora escolhidos do banco | ✅ Feito | 5. Painel avançado | Painel | Funcionalidade | /admin/projetos/[id] | 2026-12-10 | Código (Claude) | |
| Volta dos 40 projetos do portfólio antigo que já têm capa | ✅ Feito | 4. Conteúdo | Conteúdo | Conteúdo | /projetos | 2026-12-10 | Código (Claude) | |
| Categorias em lista única, seleção múltipla e filtro de setor/área | ✅ Feito | 5. Painel avançado | Site público, Painel | Funcionalidade | /projetos | 2026-12-10 | Código (Claude) | "Comunicação política" desativada |
| Quadro de status dos projetos (checklist por cor, reprovar thumb, comentários da equipe) | ✅ Feito | 5. Painel avançado | Painel | Tela | /admin/quadro | 2026-12-10 | Código (Claude) | |
| Planilha editável do quadro (células, colunas e obrigatórios configuráveis) | ✅ Feito | 5. Painel avançado | Painel | Tela | /admin/planilha | 2026-12-10 | Código (Claude) | |
| Categorias editáveis + opção "manter conectado" | ✅ Feito | 5. Painel avançado | Painel | Tela | /admin/categorias | 2026-12-10 | Código (Claude) | |
| Site novo na main (PR #9) | ✅ Feito | 6. Mídia e infraestrutura | Infra/DNS | Funcionalidade | | 2026-12-10 | Código (Claude) | |
| Projetos em rascunho: Disney+ Percy Jackson em Salvador e Bem Bolado × Pizzaria Dilaura | 🔧 Feito — falta configurar/testar | 4. Conteúdo | Conteúdo | Conteúdo | /admin | 2026-12-10 | Áquila (manual) | Revisar e publicar |
| Revisar os rascunhos da base importada e publicar os que têm projeto final | ⏳ A fazer | 4. Conteúdo | Conteúdo | Conteúdo | /admin/quadro | | Áquila (manual) | Usar quadro e planilha |
| Gerar thumbs dos projetos sem clipe (SQL que põe na fila) | 🔧 Feito — falta configurar/testar | 4. Conteúdo | Worker/automação | Configuração manual | | 2026-12-10 | Áquila (manual) | Rodar o SQL e acionar o worker |
| Entrada automática pelo Frame.io (webhook + worker) | 🔧 Feito — falta configurar/testar | 7. Próximos passos | Worker/automação | Configuração manual | /api/frameio/* | | Áquila (manual) | Falta credencial da Adobe e conferir pontos "CONFERIR" da API V4 |
| Sugestão de título e descrição pelo Claude | 🔧 Feito — falta configurar/testar | 7. Próximos passos | Worker/automação | Configuração manual | /admin/projetos/[id] | | Áquila (manual) | Precisa de ANTHROPIC_API_KEY nos secrets do GitHub |
| Worker rodando na hora (GITHUB_DISPATCH_TOKEN na Netlify) | ⏳ A fazer | 7. Próximos passos | Worker/automação | Configuração manual | | | Áquila (manual) | Sem ele, roda a cada 5 min |
| DNS na Cloudflare ativo (MX, SPF, DKIM, site em "DNS only") | 🔧 Feito — falta configurar/testar | 6. Mídia e infraestrutura | Infra/DNS | Configuração manual | | | Áquila (manual) | Checklist em docs/GUIA-OPERACIONAL.md |
| Supabase: URLs de autenticação e teste do Primeiro acesso com operador real | ⏳ A fazer | 6. Mídia e infraestrutura | Banco (Supabase), Painel | Configuração manual | /admin/login | | Áquila (manual) | |
| Rodar no Supabase as migrations novas (até 0025) | ⏳ A fazer | 6. Mídia e infraestrutura | Banco (Supabase) | Configuração manual | | | Áquila (manual) | Conferir quais já rodaram |
| E-mails do login pelo Google Workspace (SMTP no Supabase) | ⏳ A fazer | 7. Próximos passos | Infra/DNS | Configuração manual | | | Áquila (manual) | Resolve o limite de e-mails do Supabase grátis |
| Pixels: Clarity, Google Analytics e Meta Pixel | ⏳ A fazer | 7. Próximos passos | Site público | Configuração manual | | | Áquila (manual) | Só preencher os IDs na Netlify |
| Grupo operacional@aquilaoliveira.com e operadores aprovados | 🔧 Feito — falta configurar/testar | 6. Mídia e infraestrutura | Painel | Configuração manual | /admin/operadores | | Áquila (manual) | |
| Cancelar a Hostinger (só depois do DNS testado) | ⏳ A fazer | 6. Mídia e infraestrutura | Infra/DNS | Configuração manual | | | Áquila (manual) | Por último |
| Entrada automática por pasta do Google Drive | ⏳ A fazer | 7. Próximos passos | Worker/automação | Funcionalidade | | | Código (Claude) | Subpastas = frente; nome do arquivo = ano/cliente/título |
| Tela de configuração das entradas de vídeo (Frame.io/Drive) no painel | ⏳ A fazer | 7. Próximos passos | Painel | Tela | /admin/entradas (sugestão) | | Código (Claude) | Hoje é tudo por variável de ambiente |
| Página de Contato / Orçamento com formulário (categorias de serviço) | ⏳ A fazer | 7. Próximos passos | Site público | Tela | /contato (sugestão) | | Código (Claude) | As etiquetas "O que eu faço" já seguem as categorias do formulário |
| Versão do site em inglês | ⏳ A fazer | 7. Próximos passos | Site público | Tela | /en (sugestão) | | Código (Claude) | Hoje só português |
| Rádio com trilhas próprias | ⏳ A fazer | 7. Próximos passos | Site público | Funcionalidade | todas | | Código (Claude) | Hoje usa playlist do YouTube |
| Vídeos das edições nos cases (espaço "em breve") | ⏳ A fazer | 4. Conteúdo | Conteúdo | Conteúdo | /projeto/[slug] | | Áquila (manual) | Aparece "Vídeos desta edição em breve" |

## Mapa de telas (to-do)

**Site público — prontas**
- [x] Home — `/`
- [x] Projetos (abertura "memórias", acervo com filtros, selecionados) — `/projetos`
- [x] Página do projeto (vídeo no topo, ficha técnica, resultados) — `/projeto/[slug]`
- [x] Sobre (trajetória, marcas, agências, fotos) — `/sobre`
- [x] Mídia kit (link fechado) — `/midia-kit`
- [x] Pré-visualização do projeto — `/previa/[id]`
- [x] Página 404

**Painel — prontas**
- [x] Login, Primeiro acesso e Esqueci a senha — `/admin/login`
- [x] Redefinir senha — `/admin/redefinir`
- [x] Lista de projetos — `/admin`
- [x] Editor do projeto — `/admin/projetos/[id]`
- [x] Quadro de status — `/admin/quadro`
- [x] Planilha do quadro — `/admin/planilha`
- [x] Dashboard — `/admin/dashboard`
- [x] Fotos — `/admin/fotos`
- [x] Marcas — `/admin/marcas`
- [x] Categorias — `/admin/categorias`
- [x] Higienização — `/admin/higienizacao`
- [x] Operadores — `/admin/operadores`

**Telas que faltam**
- [ ] Contato / Orçamento com formulário
- [ ] Versão em inglês do site
- [ ] Painel: configuração das entradas de vídeo (Frame.io e pasta do Google Drive)

## Decisões já tomadas

| Assunto | Decisão |
|---|---|
| Hospedagem do site | Netlify (plano Personal), publica a cada merge na `main` |
| DNS | Cloudflare grátis |
| Mídia (vídeos, fotos, logos, thumbs) | Cloudflare R2 em media.aquilaoliveira.com |
| Banco e login | Supabase, com RLS em todas as tabelas e aprovação de operadores |
| Domínio | Continua no Squarespace Domains |
| E-mail | Google Workspace (não muda) |
| Hostinger | Cancelar só depois do DNS migrado e testado |
