# NEXUS VR SCREEN

Base nativa em Swift/SwiftUI para experimentar visualização **Side-by-Side (SBS) Clone** em um VR Box e avaliar, com consentimento do iOS, o recebimento de amostras ReplayKit. O app não modifica Blood Strike, não injeta código e não implementa cheats.

> **Limitação central do iOS:** não é possível manter o Nexus exibindo o jogo em SBS no mesmo iPhone enquanto o jogo é o app em primeiro plano. O app do jogo e o viewer são processos/apps diferentes; o iOS pode suspender o app Nexus ao ir para background, e o ReplayKit não devolve quadros ao jogo nem cria overlay sobre ele. A extensão incluída registra métricas e uma miniatura de diagnóstico esparsa — **não** uma ponte de vídeo ao vivo. Veja [Arquitetura e pesquisa](Documentation/ARCHITECTURE.md).

## Funcionalidades desta base

- Interface dark premium em SwiftUI: Início, Biblioteca, Transmissão, Visualizador e Sobre.
- Cena de demonstração animada em Metal com duas vistas idênticas, sem depender de Blood Strike.
- Controles de escala, separação, alinhamento vertical e distorção radial aproximada.
- `RPSystemBroadcastPickerView` + Broadcast Upload Extension com callbacks de início, pausa, retomada e fim.
- Telemetria da extensão: número de quadros, dimensão, intervalo de PTS e tempo aproximado de processamento; miniatura JPEG de baixa frequência via App Group.
- `CoreMotion`: pitch/roll, calibração e sensibilidade local.
- `GameController`: detecção e identificação de controle conectado.
- Documentação explícita de limites, testes pendentes e roadmap.

## Estrutura

```text
NexusVRScreen/       App SwiftUI, interface, picker e entitlements
BroadcastExtension/  RPBroadcastSampleHandler + Info.plist/entitlements
VRRenderer/          MTKView, shader SBS e ajustes de lentes
Core/                Estado compartilhado, GameController e CoreMotion
Resources/           Reservado para assets licenciados (demo atual é shader sintético)
Documentation/       Arquitetura, relatório de testes e roadmap
project.yml          Configuração XcodeGen para app e extensão
```

## Requisitos para compilar

- Mac com Xcode 15+ e SDK iOS 16+ (deployment target iOS 16).
- XcodeGen instalado (`brew install xcodegen`).
- Apple Developer Team para instalar/assinar em device e registrar App Group.
- iPhone físico recomendado para ReplayKit, giroscópio, controle Bluetooth e headset.

### Gerar e abrir

```bash
xcodegen generate
open NexusVRScreen.xcodeproj
```

No Xcode:

1. Selecione os targets `NexusVRScreen` e `BroadcastExtension`; atribua a mesma Team de assinatura.
2. Crie um App Group na conta Developer e troque `group.com.nexusvrscreen.shared` em `Core/SharedBroadcastState.swift`, `NexusVRScreen/NexusVRScreen.entitlements` e `BroadcastExtension/BroadcastExtension.entitlements` pelo ID registrado. Confirme que os profiles dos dois targets têm o entitlement.
3. Confirme os Bundle IDs `com.nexusvrscreen.app` e `com.nexusvrscreen.app.broadcast` disponíveis na equipe. Altere no `project.yml` se necessário e regenere.
4. Selecione um iPhone ou simulador e compile. ReplayKit real e GameController/CoreMotion exigem validação em hardware.
5. Para captura de tela inteira, abra o Controle Central, mantenha pressionado Gravação da Tela, escolha **Nexus Broadcast** e confirme. A miniatura/métricas aparecem quando o Nexus voltar ao foreground. O picker dentro do app oferece o fluxo controlado pelo sistema, mas não dá controle silencioso da sessão.

## Demonstração e renderizador

A aba Visualizador renderiza um padrão animado procedural no fragment shader Metal e divide a imagem em duas cópias idênticas. Serve para testar a geometria SBS e os controles sem o jogo; **não é um vídeo de arquivo nem um feed do ReplayKit**. A entrada de vídeo da extensão não está conectada ao renderer. Não existe profundidade estéreo real nesta demo.

O viewer oculta overlays persistentes e pede que o aparelho seja girado para horizontal. A rotação deve ser validada em iPhone com o bloqueio de orientação do usuário considerado. O app declara suporte a retrato e paisagem.

## Testes e resultados

Consulte [Documentation/TEST_REPORT.md](Documentation/TEST_REPORT.md). O ambiente atual não possui macOS, Xcode, Swift ou iPhone, portanto a compilação nativa, captura real e latência não foram validadas. Nenhum resultado de dispositivo é inventado. `lastProcessingMS` e intervalo PTS são apenas métricas locais, não latência motion-to-photon.

## Limitações conhecidas

- O mesmo aparelho não pode executar o jogo em primeiro plano e mostrar simultaneamente o viewer Nexus por cima/ao lado.
- App Group entre app/extension é armazenamento compartilhado de status/miniatura, não transporte eficiente de vídeo em tempo real.
- App de origem/conteúdo protegido pode não fornecer imagem/áudio capturável; não há garantia específica para Blood Strike sem teste no iPhone e iOS-alvo.
- ReplayKit exige início/consentimento do usuário e é controlado pelo sistema.
- Controle e sensores são observados localmente; não controlam o jogo. O jogo precisa oferecer suporte aos comandos.
- Ajuste de distorção não é perfil óptico calibrado para cada headset.
- O ID App Group de exemplo precisa ser substituído por um grupo real e assinado.

## Segurança e privacidade

Sem credenciais, tokens, servidores externos ou coleta remota. A extensão mantém somente estado leve e uma miniatura local no container compartilhado. O usuário inicia a transmissão pela UI do iOS. Não há jailbreak, modificação de jogo ou bypass de proteção.

## Referências técnicas

- [ReplayKit](https://developer.apple.com/documentation/replaykit)
- [RPBroadcastSampleHandler](https://developer.apple.com/documentation/replaykit/rpbroadcastsamplehandler)
- [RPSystemBroadcastPickerView](https://developer.apple.com/documentation/replaykit/rpsystembroadcastpickerview)
- [WWDC17 — Screen Recording and Live Broadcast](https://developer.apple.com/videos/play/wwdc2017/606/)
- [Core Video Metal Texture Cache](https://developer.apple.com/documentation/corevideo/cvmetaltexturecache)

## Roadmap

Veja [Documentation/ROADMAP.md](Documentation/ROADMAP.md). Próxima etapa é compilar/assinar no Xcode, validar o App Group e exercitar a extensão em device. A continuação do objetivo principal exigiria um destino de visualização em outro dispositivo, porque o iOS não deixa o app Nexus renderizar simultaneamente ao jogo em primeiro plano.
