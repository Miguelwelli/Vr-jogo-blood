# Sessão

**Cinema sem fim, direto dos seus addons.** Um aplicativo de filmes e séries inspirado na experiência de streaming moderna, construído sobre o **protocolo aberto de addons do Stremio**.

Não é uma vitrine estática: catálogos, metadados, sinopses, episódios e fontes vêm dos addons que você instala — o app lê os manifestos, descobre os recursos disponíveis e compõe a interface em tempo real.

---

## O que está incluído

| Área | Detalhes |
| --- | --- |
| **Início** | Banner rotativo em tela cheia com logo, sinopse, nota IMDb e trailer; fileiras de "Continuar assistindo", "Minha lista", Top 10 numerado, séries, aclamados, gêneros e lançamentos |
| **Perfis** | Tela "Quem está assistindo?", até 5 perfis, avatares vetoriais próprios, cores, modo infantil, listas e histórico isolados por perfil, tudo local |
| **Busca** | Busca instantânea em todos os addons que suportam pesquisa, filtro por filmes/séries, buscas recentes e navegação por gênero |
| **Título** | Backdrop cinematográfico, ficha técnica, episódios por temporada, "títulos parecidos", trailer e painel de fontes |
| **Fontes** | Consulta os addons de stream e organiza por addon, com qualidade, seeds, tamanho e ações (player direto, link externo, copiar) |
| **Addons** | Instalação por URL (`https://`, `stremio://`), validação de manifesto, ativar/desativar, remover, recomendações |
| **Dock** | Navegação inferior flutuante em **Liquid Glass**: refração, borda cromática, brilho que segue o cursor e ampliação estilo macOS |
| **Player** | Reprodução direta de MP4/WebM e HLS (`hls.js`), atalhos de teclado, retomada de progresso e gravação automática no histórico |
| **PWA** | Manifest, ícone, tema e layout seguro para iOS/Android |

---

## Como funciona

O Sessão fala o mesmo contrato dos addons do Stremio:

```
<addon>/manifest.json
<addon>/catalog/{type}/{id}/genre={g}&skip={n}.json
<addon>/catalog/{type}/{id}/search={q}.json
<addon>/meta/{type}/{id}.json
<addon>/stream/{type}/{id}.json        (séries: tt0000000:1:1)
<addon>/subtitles/{type}/{id}.json     (séries: tt0000000:1:1)
<addon>/catalog/anime/{id}.json        (anime: ids kitsu:7442, episódio kitsu:7442:5)
```

**Duas camadas de transporte**, com fallback automático:

1. `GET /api/stremio?u=<addon>&p=<caminho>` — proxy no servidor (cache de 10 min, resposta com `s-maxage`), com bloqueio de SSRF para hosts privados e apenas rotas de addon permitidas.
2. Se o proxy falhar, o navegador consulta o addon diretamente (o protocolo exige CORS). Isso mantém o app funcional em ambientes sem saída de rede no servidor.

### Kit inicial

O app nasce com vinte addons: dez gerais, com prioridade para conteúdo em português, e dez de
**desenhos e animes**. Os de catálogo vêm primeiro porque é o que alimenta a página inicial:

| Addon | O que traz |
| --- | --- |
| Cinemeta | catálogo e metadados do IMDb (essencial) |
| Mico-Leão Dublado 🇧🇷 | catálogo de filmes dublados, por gênero |
| FenixFlix | catálogo PT-BR + links diretos (filmes, séries, novelas, animes) |
| IMDB Catalogs | listas temáticas do IMDb |
| BXStreams | filmes, séries e doramas dublados com `.mp4` direto |
| Torrentio Brasileiro | Torrentio pré-configurado para provedores dublados (P2P) |
| Torrentio | fontes gerais (P2P) |
| Brazuca Torrents | torrents nacionais (P2P) |
| OpenSubtitles v3 | legendas, português primeiro |
| WatchHub | onde assistir cada título nos streamings |
| **Anime Kitsu** | catálogo de anime (em alta, no ar, mais bem avaliados), metadados por episódio e legendas |
| **Streaming Catalogs Plus** | prateleiras por serviço de streaming (Netflix, Disney+, Max, Prime Video) |
| **ZinTV BR** 🇧🇷 | catálogos brasileiros e a sessão *Cinema Grátis* (domínio público, toca no app) |
| **Flix-Streams** | filmes, séries, anime e desenhos, com fontes 4K e legendas embutidas |
| **Flix-Streams Free** | versão gratuita: HDHub, Dailymotion e canais ao vivo |
| **HdHub** | animes e desenhos em HLS, por ID do Kitsu — abre no player |
| **Meteor** | torrents de anime casados por franquia, temporada e episódio |
| **TorrentsDB** | Nyaa, AnimeTosho e TokyoTosho (o acervo de anime em torrent) |
| **Comet** | agregador de torrents com filtro de qualidade e idioma |
| **MediaFusion** | fontes da comunidade com curadoria de anime |

Todos entram uma única vez (marcador `seed` no estado local): se você remover ou desativar um
deles, ele não volta. Qualquer addon pode ser trocado em **Addons**.

> **Veyra** também ficou de fora do kit: sem instalar/configurar no site do addon ele devolve só um
> link para `veyra.shardweb.app/configure`. Ele aparece na lista de recomendados com o selo
> *Requer config* — e fontes que apontam para o site do próprio addon nunca entram na lista.
>
> **FrostStream** ficou de fora do kit: sem uma conta em `froststream.cc` ele não devolve fonte —
> responde com um link para o painel do site. Dá para instalar pela lista de recomendados se você
> tiver conta; o Sessão continua escondendo esse aviso da lista de fontes.

### Estrutura

```
app/
  page.tsx                 Início
  buscar / explorar        Busca e catálogo paginado
  titulo/[type]/[id]       Detalhe, episódios e fontes
  minha-lista / perfil     Coleção e conta local
  addons                   Gerenciador de addons
  perfis                   Seletor de perfis
  api/stremio              Proxy de addons
components/                Hero, Dock, cartões, modais, shell
lib/
  addons.ts                Protocolo, normalização de URL, cache, busca
  store.tsx                Perfis, listas, histórico, addons (localStorage)
  hooks.ts / utils.ts      Hooks e formatação
```

---

### Desenhos e animes

O addon de catálogo de anime fala um dialeto próprio do protocolo: os títulos são do **Kitsu**
(`kitsu:7442`), o catálogo é servido em `/catalog/anime/…` e o episódio na forma `kitsu:7442:5`.
O Sessão trata isso como cidadão de primeira classe:

- O tipo `anime` aparece como **série** na interface, mas a URL do addon continua `anime` — o app
  guarda os dois (`type` e `apiType`) na prateleira.
- IDs de anime (`kitsu`, `mal`, `anilist`, `anidb`) entram na busca, nas listas e no histórico.
- Ao abrir um título, o app usa o **mapa de episódios**: se o episódio do Kitsu aponta para um
  episódio do IMDb (`imdb_id` + `imdbSeason`/`imdbEpisode`), as fontes são consultadas com esse par
  — é assim que um anime de catálogo Kitsu encontra legenda e dublagem nos addons brasileiros.
  Quando não há equivalência, a consulta cai de volta para o ID do Kitsu.
- A home tem **uma** prateleira só para o tema — *Animes e desenhos* — que mistura o catálogo de
  anime do Kitsu com a animação da Cinemeta, alternando os títulos (`CatalogRow.sources`).

## Assistindo dentro do app

O player é nativo (HTML5 + `hls.js`) e toca **qualquer fonte que o addon entregue como link
HTTP(S)** — é o caso de addons agregadores de fontes web (MediaFusion, Comet, WebStreamr e
similares, públicos ou instâncias próprias), de addons de canais e de coleções pessoais:

| O addon devolve | O que acontece |
| --- | --- |
| `url` terminando em `.m3u8` (ou marcada como HLS) | player com `hls.js`; fallback automático se a URL não tiver extensão |
| `url` `.mp4` / `.webm` / `.m4v` | reprodução progressiva direta |
| `url` sem extensão | tenta progressivo; se o `<video>` recusar, tenta HLS automaticamente |
| `url` em `http://` | tenta primeiro como veio e depois reescreve para `https://`; sem TLS no servidor, o navegador bloqueia (chip `http` na lista e selo `Sem https` no addon) |
| `infoHash` / `magnet:` | não toca no navegador: o painel copia o magnet e abre o título no Stremio |
| `ytId` / `externalUrl` | abre no site de origem |

O painel de fontes mostra o botão **Assistir agora** (melhor fonte reproduzível, por resolução),
o filtro **Reproduzíveis no app** e mantém os torrents numa seção explicada, com magnet em um
toque.

### Quando uma fonte falha

Se a fonte escolhida não abre (link expirado, `.mkv`/HEVC ou servidor sem TLS), o player **troca
sozinho** para a próxima fonte reproduzível da fila — o usuário não precisa voltar à lista e
tentar uma por uma. A ordem prioriza `https` + português + maior resolução, então o "Assistir
agora" normalmente cai na fonte que realmente toca (FenixFlix, por exemplo, que serve HLS/mp4 em
https).

### Português primeiro

O catálogo e as fontes são priorizados em PT-BR:

- Linhas que são propaganda, convite de Discord ou aviso de login ("apoie o projeto", "não
  autenticado") são descartadas: nunca abrem site de terceiro no lugar do vídeo.
- Fontes marcadas como **Dublado**, **Dual**, **PT-BR** ou **Legendado** ganham selo na lista e
  aparecem no topo; as prateleiras de addons brasileiros abrem a página inicial.
- O filtro **Português · N** vem ligado: só entram fontes com áudio ou legenda em português.
  Um toque em **Todas** mostra o resto; se o título não tiver nenhuma fonte PT, a lista completa
  aparece automaticamente com um aviso.
- Addons inteiramente brasileiros (FenixFlix, FrostStream, Mico-Leão) herdam o idioma, então
  linhas sem etiqueta também entram no filtro — exceto quando o arquivo diz explicitamente `ENG`.
- Legendas: o player escolhe a faixa `pt` primeiro.
 Legendas vêm de addons com o recurso `subtitles` (OpenSubtitles v3 por padrão): o arquivo
`.srt` é baixado, convertido para WebVTT em memória e injetado no player — com seletor de idioma,
priorizando português.

> Torrent puro nunca toca em navegador — é limitação da plataforma, não do app. Para ver torrents
> no player interno, use uma fonte que já chegue como link HTTP (debrid configurado no addon, por
> exemplo). Caso contrário, o Sessão entrega o magnet pronto.

Para instalar um addon de links diretos: **Addons → Instalar por URL**, cole a URL do
`manifest.json` (ou um link `stremio://`) e confirme. O manifesto é validado antes de entrar.

## Rodando localmente

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # build de produção
npm start
```

Requisitos: Node **20.9+**. Nenhuma variável de ambiente ou chave de API é necessária.

---

## Deploy

O projeto é um app Next.js (App Router) pronto para a Vercel — sem configuração extra:

```bash
vercel --prod
```

ou importe o repositório no painel da Vercel (framework detectado: **Next.js**).

- Runtime: **Node 22.x** (fixado em `engines`), framework Next.js detectado.
- Card social: `public/og.png` (1200×630, estático).
- Domínio: adicione em *Settings → Domains*; `metadataBase`, canonical e OG
  acompanham o host automaticamente (`lib/site.ts`).

**No ar:** https://sessao-wine.vercel.app — projeto `sessao`, deploy automático a
partir da branch `arena/b346114a-vr-jogo-blood`.

> A URL canônica é a do projeto (`sessao-wine.vercel.app`). Os aliases por deploy
> (`*-edina-marques.vercel.app`) ficam atrás da "Deployment Protection" da Vercel.
> Para usar um domínio próprio, basta adicioná-lo ao projeto — `metadataBase`, OG
> e canonical passam a apontar para ele automaticamente.

---

## Privacidade

- Perfis, listas, histórico, buscas e addons ficam **somente no `localStorage`** do navegador.
- Não há contas, banco de dados, analytics ou telemetria.
- O proxy só repassa requisições de addon e não registra os conteúdos consultados.

## Limites e transparência

- **O Sessão não hospeda, distribui nem indexa conteúdo.** Ele apenas apresenta o que os addons instalados devolvem.
- Fontes P2P (torrent) não são reproduzíveis por navegadores; o app copia o magnet e oferece abrir no seu cliente compatível. Links HTTP/HLS tocam no player interno, com legendas.
- Metadados e sinopses vêm do Cinemeta (e, nos animes, do Anime Kitsu) e estão em inglês; a
  interface é em português.
- Sem os addons, o app entra em estado de contingência explicando o que fazer — nada de telas vazias.

## Acessibilidade e detalhes de engenharia

- Navegação por teclado (`/` e `Ctrl/⌘ + K` focam a busca; `Esc`, espaço, setas, `M` e `F` no player).
- `aria-current`, `aria-label`, `role="dialog"`, foco visível, textos alternativos e área de toque mínima de 44 px.
- Respeita `prefers-reduced-motion`, com animações desativadas globalmente.
- Tipografia **Instrument Sans / Instrument Serif** embarcada via Fontsource (sem requisições a CDNs de fonte).
- Imagens carregadas direto do addon, com fallback tipográfico desenhado quando um pôster falha.

---

<p align="center"><strong>Sessão</strong> · cinema sem fim</p>
