# TeteFit — build experimental para Android

Base fixa: openGym 1.4.6, commit 97f0c91925106f505838e22e7cdc9ce49a323deb.

## Requisitos

Git, Bash, Python 3, Node.js 22, Java 21, Android Studio com SDK API 36. No Windows, use um ambiente Bash com as ferramentas Android acessíveis.

```bash
bash scripts/build-android.sh
```

O checkout fica em upstream/ (ignorado no Git); a camada TeteFit fica em overlay/. O script aplica os patches, compila o frontend, sincroniza apenas Android e solicita o APK offline debug do Gradle. A versão debug usa o nome TeteFit Teste. Os arquivos LICENSE e NOTICE do openGym permanecem intactos. Não publicar APK comercial contendo mídia Gym visual sem licença própria. A permissão upstream permite forks não comerciais com mídia inalterada e aviso preservado.

## Validação pendente

- Confirmar compilação e identificador final com sufixos .offline.test no APK debug.
- Instalar lado a lado com openGym; confirmar tema, idioma e onboarding local.
- Criar fichas na agenda, iniciar e concluir treino, verificar histórico.
- Ativar lembrete, negar permissão, mudar horário, desativar e verificar cancelamento.
- Verificar lembrete após fechar o app e em modo avião; testar restrições de bateria e reinício.
- Confirmar que a aba de alarmes não substitui o acesso à biblioteca (atalho na agenda).
- Revisar ícone, splash, strings nativas, links e avisos de terceiros.

Não há APK validado neste commit. O lembrete utiliza a janela de 60 dias do upstream, renovada ao abrir o aplicativo e ao salvar os dados. É uma notificação local, não um despertador de tela cheia.

## Interface

O painel inicial mantém os controles de treino do openGym e acrescenta cartões para agenda, alarmes, biblioteca e evolução. A agenda abre o editor da data selecionada. O logotipo, o ícone nativo e o splash têm recursos próprios; a aparência ainda precisa ser validada em aparelho.

## Compilação pelo GitHub Actions

Abra Actions → TeteFit Android → Run workflow. O workflow também roda após pushes relevantes em main. Quando a execução estiver verde, baixe o artefato TeteFit-Android-debug, extraia o ZIP e instale TeteFit-debug.apk. O APK é de teste; a assinatura debug do runner pode mudar entre builds. Não desinstale uma versão com dados sem antes exportar um backup. A assinatura persistente de distribuição será feita separadamente.

O build verifica a assinatura do APK, o pacote com.srtristesad.tetefit.offline.test, a ausência de permissões de rede e a presença da permissão de notificações. O ícone e splash próprios foram adicionados como recursos vetoriais, mas a aparência real e o funcionamento dos alarmes ainda exigem instalação no dispositivo. As opções de ícones alternativas herdadas usam o mesmo símbolo nesta versão.

## Diagnóstico da CI

A execução 47724294464 falhou antes de importar ou compilar o código: sdkmanager não estava no PATH. O workflow agora instala as ferramentas de linha de comando com android-actions/setup-android, aceita as licenças do SDK e valida a presença da plataforma 36 e do aapt2 antes de compilar. Os scripts shell são verificados individualmente.

## Atualização sem perder treinos

Antes de instalar outro APK de teste, exporte um backup em Configurações → Dados e backup. Não desinstale a versão anterior sem esse arquivo. APKs de teste de runners diferentes podem ter assinaturas distintas; nesse caso o Android recusa a atualização sobre a instalação anterior. Para distribuição definitiva será necessária uma chave persistente privada, nunca armazenada neste repositório público.

## Interface simplificada e alarmes semanais

A tela inicial mostra apenas a semana, o treino do dia e a agenda. O painel detalhado continua acessível. Cada dia possui alarme semanal independente persistido no Android, com AlarmManager.setAlarmClock, toque padrão de alarme em loop, botão Desligar na notificação e limite de dois minutos. Reprogramação após reinício e mudança de fuso. O alarme repete mesmo se a ficha for alterada; desative-o manualmente nos dias de descanso. Respeita permissões, volume e Não Perturbe. Alarmes não integram o backup do openGym nesta versão. Animações originais restauradas; seleção anatômica automática, masculina ou feminina. Validar em dispositivo antes de distribuição. Não há tela de despertador dedicada.

## Demonstrações anatômicas

Em Configurações → Treino, há três escolhas: anatômica automática (segue a figura corporal do perfil), masculina e feminina. Não são três bibliotecas diferentes: o openGym oferece duas figuras e cerca de 940 exercícios com ambas as variantes. Quando não há uma variante, mostra-se a única existente. Alterar figura não altera fichas, IDs ou histórico.

A biblioteca original foi mantida, sem vídeos de terceiros. O build público offline continua com os arquivos originais de 180 px, sem ampliação e sem afirmar que são HD. O seletor informa a resolução efetivamente incluída. Os arquivos de alta resolução não estão no repositório público. Para um build local com um conjunto completo de arquivos WebP animados de 1080 px obtidos sob licença própria, informe o caminho absoluto antes de iniciar:

```bash
TETEFIT_MEDIA_1080_DIR=/caminho/privado/animacoes bash scripts/build-android.sh
```

O script valida os cabeçalhos de todos os WebP e a verificação upstream confirma que o catálogo completo está presente no pacote. Não gerar arquivos por ampliação de 180 px, não extrair mídia do APK original, não publicar a biblioteca privada no GitHub. A verificação de dimensões não comprova origem ou qualidade visual; estas e a licença precisam ser verificadas separadamente. A licença do pacote deve permitir a distribuição no TeteFit. O conjunto 1080 ainda não foi fornecido nem compilado.

### Atualização das preferências de mídia

Novos perfis começam com animações em tamanho completo. Na primeira carga de um perfil local salvo em versões anteriores, apenas a preferência de tamanho da demonstração é migrada para completa; a seleção masculina/feminina, fichas, cargas e histórico permanecem intactos. A qualidade do build é a dos arquivos originais incluídos, sem prometer 1080 px quando não disponível. Os testes de regressão da CI validam que o verificador de cabeçalhos rejeita mídia de 180 px, imagens estáticas e conjuntos mistos. Esses testes não comprovam a qualidade visual nem substituem testes em aparelho. A compilação pública permanece em 180 px até obter mídia licenciada.

## Visual aprovado

Início, agenda e treino seguem o mockup em rosa e vinho. A imagem do treino é a demonstração estática disponível do primeiro exercício real; não são usadas fotografias inventadas como demonstrações. Perfil abre configurações; a biblioteca continua acessível pelo início. O botão concluir série usa o mesmo callback do controle existente, somente para uma série comum sem temporizador ou lados separados. O manifesto preserva os componentes nativos de alarme e a CI exige suas permissões e seu registro no APK. Ainda é necessária validação visual e funcional em aparelho físico.

### Refinamento do treino

Cartões de séries e repetições usam dados reais do exercício ativo e só aparecem no modo de cartões para séries comuns; movimentos temporizados, cardio e séries por lado conservam seus controles específicos. O cronômetro existente mantém todas as ações e recebe apenas o acabamento rosa/vinho. O editor de alarme recebe foco ao abrir. A ação de treino concluído prioriza o histórico mesmo em dias com múltiplas sessões. Nenhum teste físico foi realizado.

### Progresso e perfil

O perfil ganhou cabeçalho próprio e atalhos para exercícios, histórico e agenda, preservando a busca e todas as opções de configuração. A tela de progresso mantém os cálculos e gráficos upstream com a identidade rosa e vinho. Não foram acrescentados dados fictícios nem alterada a lógica do histórico. Validação visual em dispositivo ainda pendente.

### Recuperação de alarmes

Horários previamente salvos são reagendados ao abrir a atividade, após atualizar o aplicativo, reiniciar o aparelho, alterar hora/fuso ou receber concessão da permissão de alarmes exatos. O áudio solicita wake lock enquanto toca; erros de restauração e reprodução são registrados no Logcat. Testes Java independentes verificam horários passados/futuros, mudança de semana e ano, horário de verão e horários inválidos. A CI não cancela uma compilação já iniciada ao receber uma atualização. Isso não comprova disparos reais: testar bloqueio de tela, notificações, volume e reinicialização no Android. O backup manual e assinatura permanente permanecem pendentes.

### Retorno às demonstrações originais

O Free Exercise DB with Videos foi descontinuado. O aplicativo usa exclusivamente as demonstrações originais do openGym para exercícios integrados, preservando mídia personalizada do usuário. As três opções de figura permanecem. Não há download externo de vídeos no build. O catálogo inteiro, fichas, histórico, agenda, alarmes e redesign permanecem. O suporte opcional a animações originais de maior qualidade depende de autorização própria e dos arquivos compatíveis. O build público permanece em 180 px. A integração antiga está disponível no histórico Git, não na árvore ativa. A compilação desta alteração ainda precisa ser verificada.

### Ampliação visual experimental

Durante um treino com vídeo original de baixa resolução, o botão Melhorar imagem permite comparar a reprodução normal com um filtro Lanczos-2 em WebGL. A saída de exibição tem até 360 px, sem criar arquivos, transmitir quadros ou usar IA. A imagem original continua por baixo da camada, e a reprodução normal permanece quando o filtro é desligado, indisponível ou falha. O filtro é opt-in, apenas para demonstrações integradas em cartões de treino completos, limitado a clipes de até 240 px; mídia personalizada e clipes HD não são alterados. A resolução real da fonte continua 180 px. O ganho visual, desempenho e compatibilidade de GPU ainda precisam ser avaliados no Android. Não se trata de uma licença para distribuir animações alteradas.

### Proteção de desempenho do filtro

O Lanczos-2 calcula oito pesos por fragmento em vez de recalculá-los a cada amostra. A reprodução original continua quando o filtro falha. Cinco submissões consecutivas de desenho acima de 20 ms reduzem a saída de 360 para 270 px; cinco novas submissões lentas desativam o filtro. A medida é de tempo CPU de submissão e não mede diretamente a execução GPU. A camada deixa de desenhar quando o vídeo está fora da tela ou o documento oculto. Testes Node com dimensões e tempos sintéticos cobrem a política de redução, sem processar imagens do catálogo. O ganho visual e o desempenho real ainda requerem teste físico.

### Preferência de exibição por aparelho

Configurações → Treino → Demonstração dos exercícios oferece Original (padrão), Melhorada (360 px com redução adaptativa) e Leve (270 px). A preferência fica no armazenamento local do aparelho, sem sincronização nem mudança de perfil, e é compartilhada pelo botão no cartão. Falhas preservam a animação original. Para evitar vários contextos WebGL simultâneos em uma lista longa, o filtro foi limitado ao cartão de exercício individual, excluindo listas, superséries compactas, clipes HD e mídia personalizada. O modo escolhido não cria uma fonte HD. Testes Node cobrem normalização e orçamento inicial; GPU e aparência real ainda não foram validadas em dispositivo.

### Ciclo de reprodução do filtro

A camada WebGL cancela callbacks pendentes quando o vídeo é pausado, sai da tela ou o aplicativo é ocultado. Ao voltar, redesenha o quadro visível e continua apenas se o vídeo estiver em reprodução. A prévia de deslize não inicia outro filtro. A troca de mídia local usa a URL vinculada ao exercício atual, evitando apresentar a demonstração anterior enquanto carrega. Chaves React do vídeo e da camada de filtro são distintas. Testes Node verificam quando o agendamento é permitido, mas não substituem testes de reprodução no Android. Nenhum arquivo de animação foi modificado.

### Correção de reaplicação do overlay

A CI 47743433272 falhou ao reaplicar a alteração do cartão Workout.jsx: a restauração reconhecia somente o código original ou a versão intermediária, não a versão final. As migrações de Media.jsx e Workout.jsx agora reconhecem explicitamente o estado final antes dos estados legados. Testes de regressão cobrem as versões conhecidas, duplicação e ausência de âncora; a CI também compara o hash do diff upstream após duas aplicações. A compilação do novo commit precisa ser confirmada.

### Instalação definitiva (opcional)

O build local agora aceita `bash scripts/build-android.sh release`, com chave privada fornecida externamente e código de versão crescente. Veja [RELEASE.md](RELEASE.md). O APK de teste permanece inalterado; a versão definitiva tem pacote distinto. Não foram criadas chaves nem testado o build release nesta etapa.

### Backup de alarmes semanais

Os novos backups JSON, ZIP e automáticos incluem `tetefitWeeklyAlarms` versão 1, com dias 0–6 e horários HH:mm. A extensão fica fora do perfil importado. Backups antigos ou inválidos não alteram os alarmes atuais; um mapa válido vazio desativa todos. A confirmação informa a substituição. A restauração nativa valida dados, usa os mesmos IDs por dia e tenta reverter em caso de falha. Quando faltam permissões, os horários permanecem salvos e a agenda oferece ativação. Exportações manuais falham se não conseguem ler os alarmes; backups automáticos preservam os treinos e registram aviso no console. Testes da extensão adicionados à CI. Corrigida a atribuição Gradle do código de versão (falha da CI 47744362301). Compilação e testes reais em Android pendentes.

### Build de celular e recuperação de permissões

A CI 47817098507 passou nos testes de backup e na reaplicação do overlay, mas falhou na configuração do módulo Wear OS: seu leitor de versão exigia a linha literal `versionCode 57`. A linha literal foi restaurada, com sobrescrita condicional por propriedade Gradle para releases. Os builds offline agora passam `-PtetefitPhoneOnly=true` para não configurar o módulo de relógio, que não integra o APK offline. Alarmes salvos com permissões ausentes ficam pendentes; o retorno à atividade verifica as permissões e tenta reagendar somente quando necessário. Se um disparo for bloqueado por permissões, a agenda mantém os horários e permite reativação. O botão de ativação abre as configurações de notificações quando necessário. Não altera os vídeos, a interface principal nem os dados de treino. Nova CI e validação física pendentes.

### Teste de assinatura definitiva na CI

Após gerar e publicar somente o APK debug, a CI executa um teste do fluxo release com chave PKCS12 descartável e senha aleatória no diretório temporário. Compila versões 58 e 59, valida assinatura, versão, pacote, permissões, alinhamento e ausência de depuração, e compara a impressão SHA-256 do certificado das duas versões. A chave e os APKs release de teste são apagados, sem publicação. Isso verifica pré-requisitos de atualização, não instala o APK nem comprova preservação dos dados em aparelho físico. A chave definitiva do proprietário continua necessária. O verificador agora também exige WAKE_LOCK para a reprodução do alarme.

### Verificação criptográfica do certificado release

A CI 47821764137 compilou e assinou o APK release versão 58 e passou na verificação de pacote, versão, alinhamento e permissões. Falhou depois, na extração textual da impressão SHA-256 do apksigner; a versão 59 ainda não foi construída nesse teste. O teste agora usa diretamente ApkVerifier da biblioteca apksig incluída no Android SDK, exige exatamente um certificado de assinatura, calcula SHA-256 sobre o DER e compara com o certificado exportado da chave descartável. A segunda versão deve apresentar o mesmo certificado. Não depende do texto exibido pela ferramenta. Nova execução da CI necessária; não foi feita instalação em dispositivo.

### Teste de inicialização em emulador Android

A CI 47822712558 aprovou compilação debug e release e comparação criptográfica das versões 58 e 59. Um segundo job agora instala exclusivamente o APK experimental em emulador Android 35 novo, desliga Wi-Fi e dados, abre MainActivity e verifica que a tela inicial offline aparece, o processo permanece ativo e não há crash do pacote. Captura tela, hierarquia de UI e logs para diagnóstico. O teste recusa instalação em aparelhos físicos ou em emulador que já contém o pacote. O job ainda não foi executado nesta revisão. Veja DEVICE-QA.md para testes manuais.

### Correção do ambiente de emulação

A CI 47831281734 compilou e assinou os APKs, mas o emulador não iniciou. O relatório `emulator.txt` confirma `Unknown AVD name [tetefit-ci]`: não havia registro do dispositivo no diretório consultado pelo emulador. O job agora define ANDROID_AVD_HOME de forma explícita e compartilhada, cria o dispositivo em caminho conhecido, verifica o registro e a configuração antes de iniciar e registra a lista de AVDs. O novo script de boot monitora o processo e exibe erros no log caso ele termine antes da inicialização. O teste de aplicativo não foi alcançado na execução anterior; nova validação pendente.
