# Arquitetura e investigação técnica

## Conclusão executiva

NEXUS VR SCREEN é uma aplicação auxiliar, não um modo de visualização que permanece sobre o Blood Strike. No iOS, o jogo e o visor são aplicativos diferentes: quando o usuário troca para o jogo, o app Nexus deixa de ser o app em primeiro plano e pode ser suspenso. O Broadcast Upload Extension recebe amostras em um processo separado; o sistema não oferece uma API para devolver esses quadros para dentro do jogo ou compor uma janela do Nexus por cima dele. Portanto, a experiência literal “jogar no Blood Strike e ver o visor SBS no mesmo iPhone simultaneamente” não é implementável por uma app pública normal do iOS.

A alternativa desta base é honesta e testável: (1) visualizador Metal em SBS Clone com cena temporal sintética; (2) extensão ReplayKit para receber quadros quando o sistema e o app de origem permitem, medir dimensões/intervalos/custo local e gravar uma miniatura JPEG de diagnóstico no App Group; (3) exibição desses dados depois de retornar ao Nexus. Não há ponte de vídeo em tempo real entre a extensão e o renderer, nem profundidade falsa.

## Componentes

- `NexusVRScreen/`: app SwiftUI, fluxos Home, Biblioteca, Transmissão, Visualizador e Sobre.
- `BroadcastExtension/`: `RPBroadcastSampleHandler`; consome amostras de vídeo, calcula métricas simples e salva um JPEG esparso.
- `VRRenderer/`: `MTKView` e shader Metal. A textura de entrada atual é uma cena sintética animada gerada no fragment shader; SBS mostra duas cópias da mesma fonte.
- `Core/`: estado pequeno compartilhado no App Group e leitura de sensores/controles disponíveis.
- `Resources/`: reservado para recursos adicionais; a demonstração atual não depende de um clipe externo.

## Pesquisa ReplayKit e comportamento do sistema

1. **`RPBroadcastSampleHandler` / Broadcast Upload Extension.** O sistema instancia a extensão e entrega `CMSampleBuffer` de vídeo e, se disponível, áudio. O Info.plist registra `NSExtensionPointIdentifier = com.apple.broadcast-services-upload`, a classe principal `SampleHandler` e `RPBroadcastProcessMode = RPBroadcastProcessModeSampleBuffer` tanto diretamente dentro de `NSExtension` (para compatibilidade com validação de distribuição) quanto em `NSExtensionAttributes` (metadado de modo ReplayKit usado na descoberta da extensão). A extensão pode tratar a amostra, codificá-la ou enviá-la a um destino. O callback não dá ao app hospedeiro um mecanismo para escrever de volta no jogo. A extensão tem orçamento de recursos menor que um app; o processamento foi deliberadamente limitado e a miniatura é atualizada aproximadamente a cada dois segundos. Veja [ReplayKit](https://developer.apple.com/documentation/replaykit), [RPBroadcastSampleHandler](https://developer.apple.com/documentation/replaykit/rpbroadcastsamplehandler) e [WWDC17: What's New with Screen Recording and Live Broadcast](https://developer.apple.com/videos/play/wwdc2017/606/).
2. **`RPSystemBroadcastPickerView`.** É um atalho para UI de seleção controlada pelo sistema. Não concede ao app controle silencioso sobre a sessão, e o usuário inicia/encerra a transmissão. O picker está incluído no fluxo. Para escolher o serviço durante captura da tela inteira, a interface mais explícita é manter pressionado Gravação da Tela no Controle Central e escolher Nexus Broadcast. O comportamento exato depende da versão do iOS e do fluxo de início.
3. **Captura de app de terceiro.** A captura é autorizada pelo usuário e mediada pelo iOS. Uma extensão selecionada pelo sistema pode receber imagens da tela disponíveis durante a sessão, mas não há garantia de que cada app/conteúdo forneça pixels ou áudio utilizáveis: conteúdo protegido, políticas do app, overlays excluídos e restrições do sistema podem bloquear ou ocultar material. A captura iniciada por `RPScreenRecorder` dentro de um app não é uma API geral para espiar outro app. Não se deve prometer captura de Blood Strike até validar um dispositivo, versão do iOS e fluxo de Controle Central específicos.
4. **Suspensão em background.** O iOS não oferece execução genérica contínua em background para manter um viewer/renderizador de jogo em outro app. O app que perde foco pode ser suspenso; a extensão é um processo distinto e não fornece a superfície de UI do app. Os dados do App Group aqui são um arquivo de estado pequeno e uma imagem de diagnóstico — não um canal contínuo de quadros.
5. **`CMSampleBuffer`.** A extensão extrai `CVPixelBuffer` com `CMSampleBufferGetImageBuffer`, dimensões via Core Video e PTS via Core Media. O intervalo é a diferença entre PTS consecutivos recebidos, não uma medição de tempo de captura para apresentação. A amostra é tratada como emprestada: não é retida por uma fila de renderização. A miniatura é produzida esparsamente por Core Image/ImageIO.
6. **Metal.** O visualizador usa `MTKView` e um fragment shader para SBS, zoom, offset vertical e distorção radial básica. Metal permite renderização direta na GPU, mas este build ainda não importa `CVPixelBuffer` da extensão para uma textura Metal. Consulte [Core Video Metal texture cache](https://developer.apple.com/documentation/corevideo/cvmetaltexturecache) e [WWDC22: Display HDR video in EDR with AVFoundation and Metal](https://developer.apple.com/videos/play/wwdc2022/110565/).
7. **Estereoscopia.** Duplicar uma imagem 2D não é estéreo. Um par de câmeras ou a fonte do jogo teria de fornecer duas vistas diferentes. O modo entregue é estritamente Clone; não é produzida disparidade artificial.

## Comunicação app–extensão

O App Group (`group.com.nexusvrscreen.shared`) armazena apenas `broadcast-status.json` e `broadcast-thumbnail.jpg`. Ambos os alvos precisam do entitlement App Groups com o mesmo identificador e provisioning profile válido. O código precisa substituir o identificador de exemplo por um grupo criado na equipe Apple Developer usada para assinar. O app consulta o estado periodicamente quando está em primeiro plano. Não se usa `UserDefaults` para tráfego de vídeo, nem se grava vídeo completo no disco.

## Latência e consumo

Não existe número de latência ponta a ponta neste checkout: não foi executado em iPhone nem com Xcode/ReplayKit. A métrica local `lastProcessingMS` é o tempo de parede medido no callback para a rotina síncrona observada (inclui eventual criação de miniatura no quadro amostrado); não inclui espera do sistema, fila de captura, renderização na tela, sincronização de display, ida/volta de IPC ou tempo de resposta do jogo. `lastFrameIntervalMS` deriva de PTS consecutivos e não é latência. Não compare esses números com motion-to-photon.

Para baixo custo, o visualizador mira 30 fps, mantém o processamento do shader na GPU e a extensão evita converter cada quadro em UIImage/JPEG. Recomenda-se medir no dispositivo com Instruments (Energy Log, Metal System Trace e Time Profiler), em sessão longa, temperatura e bateria controladas.

## Sensores e controles

`CoreMotion` fornece pitch/roll para diagnóstico e calibração de zero; o controle GameController é detectado e identificado quando conectado. O app não intercepta entradas, não injeta comandos e não envia os valores ao jogo. O jogo precisa oferecer suporte próprio ao controle ou sensores.

## Orientação

O app declara orientação retrato e paisagem; a UI do viewer pede rotação horizontal e ocupa a tela. A rotação efetiva/lock de orientação deve ser verificada em aparelho real (e conforme o lock global de orientação do usuário). Não existe ajuste de orientação feito pela extensão.
