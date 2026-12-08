# Roadmap

## P0 — Validar base no Xcode
- Gerar projeto Xcode e ajustar assinaturas, App Group e bundle IDs para a equipe real.
- Compilar app + Broadcast Upload Extension, validar início/parada/pausa/retomada e tratar erros apresentados pelo sistema.
- Executar os testes de dispositivo descritos no relatório.

## P1 — Métricas e estabilidade
- Logging com rotação e diagnóstico de falhas de extensão.
- Medição com Instruments em vários iPhones, controle térmico e taxa de quadros adaptativa.
- Teste de tamanho de miniatura, retenção de estado e resiliência a sessões interrompidas.

## P2 — Vídeo de entrada suportado
- Adicionar reprodução de arquivo de teste licenciado no viewer usando AVFoundation e `AVPlayerItemVideoOutput`/CVMetalTextureCache.
- Desenhar a entrada de pixel buffer em ambas as regiões SBS e testar colorimetria, orientação, aspect ratio e fila de frames.
- Investigar uma arquitetura de receptor em outro dispositivo ou destino de broadcast, se a meta for observar uma tela enquanto o jogo permanece no primeiro plano.

## P3 — Produto
- Acessibilidade, localization, preferências persistentes e QA em dispositivos/versões suportados.
- Estimar distribuição/TestFlight e revisar privacidade, textos de consentimento e regras do App Store.
- Modo estereoscópico só quando existir fonte legítima com duas vistas simultâneas; nunca inferir profundidade sem declarar o método.
