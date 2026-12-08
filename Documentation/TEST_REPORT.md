# Relatório de testes e validação

**Status: implementação de base; validação de hardware pendente.** Este ambiente de trabalho não contém macOS, `xcodebuild`, Swift, simulador iOS nem um iPhone físico. Assim, não é possível afirmar compilação nativa, início de broadcast real, recebimento de quadros no Blood Strike, operação do giroscópio/controlador físico, orientação em headset ou latência real.

## Verificações executadas neste checkout

- [x] Inspeção da estrutura inicial e do branch.
- [x] Pesquisa documental sobre ReplayKit, extensão de upload, picker, buffers Core Media e caminho de renderização Metal. Referências: [ARCHITECTURE.md](ARCHITECTURE.md).
- [x] Implementação dos caminhos SwiftUI, ReplayKit, compartilhamento App Group, telemetria, CoreMotion, GameController e shader SBS.
- [ ] `xcodegen generate` — requer instalar XcodeGen num Mac.
- [ ] Build para dispositivo/simulador — requer Xcode e assinatura.
- [ ] Captura em app próprio de teste.
- [ ] Captura em app de terceiro e Blood Strike — resultado depende do iOS/app e consentimento; não presumir disponibilidade.
- [ ] Comunicação App Group em dispositivo assinado.
- [ ] Validação SBS, lentes e orientação em iPhone/VR Box.
- [ ] Medições de latência/consumo via Instruments.

## Procedimento manual sugerido

1. Em macOS, instalar Xcode 15+ e XcodeGen; abrir `NexusVRScreen.xcodeproj` gerado pelo `xcodegen generate`.
2. Definir uma equipe de assinatura nos dois targets. Criar um App Group real para a equipe, substituir `group.com.nexusvrscreen.shared` no código e nos dois entitlements e confirmar que os dois profiles incluem esse grupo.
3. Compilar/instalar em iPhone. Testar primeiro o app e a cena sintética do viewer; girar o aparelho, confirmar os dois painéis, alterar escala, espaçamento, alinhamento e distorção.
4. Pelo Controle Central, manter pressionado Gravação da Tela, selecionar Nexus Broadcast e confirmar. Voltar à tela inicial e verificar contagem de quadros, PTS interval, tempo de callback e miniatura. Repetir com app de teste sem DRM.
5. Testar o comportamento ao alternar apps, pausar/retomar e finalizar a sessão. O viewer não deverá continuar ao mesmo tempo que outro app está ativo; esse é o limite esperado, não um teste de falha.
6. Guardar logs/modelo de iPhone, build/iOS, taxa de quadros, resolução, temperatura e duração. Usar Instruments para latência e energia. Não usar `lastProcessingMS` como latência de ponta a ponta.
7. Fazer teste exploratório com Blood Strike somente se permitido pela versão do jogo e pelas regras locais; registrar se os quadros aparecem ou se são ocultados. Não contornar DRM ou proteções.

## Medidas disponíveis no código

- `lastFrameWidth` × `lastFrameHeight`: dimensões do último CVPixelBuffer entregue.
- `lastFrameIntervalMS`: delta entre PTS de quadros consecutivos recebidos.
- `lastProcessingMS`: custo local aproximado do processamento síncrono; atualizado em cada callback de vídeo.
- `videoFrames`: quadros de vídeo entregues desde o início da sessão.

**Resultado quantitativo atual:** nenhum número de captura/latência foi coletado. Inventar resultados seria incorreto.
