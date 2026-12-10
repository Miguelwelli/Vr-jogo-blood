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
```

**Duas camadas de transporte**, com fallback automático:

1. `GET /api/stremio?u=<addon>&p=<caminho>` — proxy no servidor (cache de 10 min, resposta com `s-maxage`), com bloqueio de SSRF para hosts privados e apenas rotas de addon permitidas.
2. Se o proxy falhar, o navegador consulta o addon diretamente (o protocolo exige CORS). Isso mantém o app funcional em ambientes sem saída de rede no servidor.

Addons instalados por padrão: **Cinemeta** (catálogo e metadados, essencial) e **Torrentio** (fontes). Legendas, catálogos alternativos e coleções da comunidade podem ser adicionados pela tela de Addons.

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

## Assistindo dentro do app

O player é nativo (HTML5 + `hls.js`) e toca **qualquer fonte que o addon entregue como link
HTTP(S)** — é o caso de addons agregadores de fontes web (MediaFusion, Comet, WebStreamr e
similares, públicos ou instâncias próprias), de addons de canais e de coleções pessoais:

| O addon devolve | O que acontece |
| --- | --- |
| `url` terminando em `.m3u8` (ou marcada como HLS) | player com `hls.js`; fallback automático se a URL não tiver extensão |
| `url` `.mp4` / `.webm` / `.m4v` | reprodução progressiva direta |
| `url` sem extensão | tenta progressivo; se o `<video>` recusar, tenta HLS automaticamente |
| `infoHash` / `magnet:` | não toca no navegador: o painel copia o magnet e abre o título no Stremio |
| `ytId` / `externalUrl` | abre no site de origem |

O painel de fontes mostra o botão **Assistir agora** (melhor fonte reproduzível, por resolução),
o filtro **Reproduzíveis no app** e mantém os torrents numa seção explicada, com magnet em um
toque. Legendas vêm de addons com o recurso `subtitles` (OpenSubtitles v3 por padrão): o arquivo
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
- Metadados e sinopses vêm do Cinemeta e estão em inglês; a interface é em português.
- Sem os addons, o app entra em estado de contingência explicando o que fazer — nada de telas vazias.

## Acessibilidade e detalhes de engenharia

- Navegação por teclado (`/` e `Ctrl/⌘ + K` focam a busca; `Esc`, espaço, setas, `M` e `F` no player).
- `aria-current`, `aria-label`, `role="dialog"`, foco visível, textos alternativos e área de toque mínima de 44 px.
- Respeita `prefers-reduced-motion`, com animações desativadas globalmente.
- Tipografia **Instrument Sans / Instrument Serif** embarcada via Fontsource (sem requisições a CDNs de fonte).
- Imagens carregadas direto do addon, com fallback tipográfico desenhado quando um pôster falha.

---

<p align="center"><strong>Sessão</strong> · cinema sem fim</p>
