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

O painel inicial mantém os controles de treino do openGym e acrescenta cartões para agenda, alarmes, biblioteca e evolução. A agenda abre o editor da data selecionada. O logotipo vetorial é provisório; ícones nativos e splash ainda precisam ser substituídos.

## Compilação pelo GitHub Actions

Abra Actions → TeteFit Android → Run workflow. O workflow também roda após pushes relevantes em main. Quando a execução estiver verde, baixe o artefato TeteFit-Android-debug, extraia o ZIP e instale TeteFit-debug.apk. O APK é de teste; a assinatura debug do runner pode mudar entre builds. Não desinstale uma versão com dados sem antes exportar um backup. A assinatura persistente de distribuição será feita separadamente.

O build verifica a assinatura do APK, o pacote com.srtristesad.tetefit.offline.test, a ausência de permissões de rede e a presença da permissão de notificações. O ícone e splash próprios foram adicionados como recursos vetoriais, mas a aparência real e o funcionamento dos alarmes ainda exigem instalação no dispositivo. As opções de ícones alternativas herdadas usam o mesmo símbolo nesta versão.
