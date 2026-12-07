# Free Exercise DB with Videos no TeteFit

Fonte escolhida: https://github.com/harshvishu/free-exercise-db-with-videos
Revisão consultada: 8df685fb8ed07dc2e35f6f81da9dcdc7219109c6.

O README informa 317 exercícios e 593 vídeos (290 masculinos e 303 femininos), Full HD 1920x1080. A seção License aplica MIT ao código e aos metadados; a seção Credits informa direitos de redistribuição do mantenedor sobre os vídeos, mas não explicita uma sublicença ao TeteFit. O README também oferece download e re-hospedagem. Confirme a autorização de inclusão/redistribuição antes de publicar os vídeos em nosso APK. Não é necessário servidor nem API no TeteFit.

## Integração

- Anatômico automático: demonstração original.
- Masculino e feminino: vídeo local Full HD da figura escolhida quando houver correspondência; animação original nos demais.
- Fichas, exercícios, IDs e histórico do openGym não mudam.
- Correspondência conservadora por nome e equipamento exatos normalizados; mapeamento manual revisado opcional. Não usar similaridade aproximada.
- O build público não baixa nem redistribui vídeos da nova fonte até que a autorização seja confirmada.

## Preparar o pacote local

Obtenha uma cópia autorizada com a estrutura original: data/exercises.json, videos/male/*.mp4, videos/female/*.mp4, LICENSE e VIDEO-LICENSE.txt contendo a autorização/atribuição aplicável aos vídeos. Instale ffprobe (FFmpeg). Não coloque a mídia no GitHub. Use caminhos absolutos:

```bash
TETEFIT_VIDEO_DIR=/caminho/privado/free-exercise-db-with-videos bash scripts/build-android.sh
```

Para um mapeamento manual revisado, defina também TETEFIT_VIDEO_MAP com o caminho de um JSON no formato {"id-openGym":"id-externo"}. O script valida resolução e codec de cada vídeo usado e gera upstream/frontend/tetefit-video-mapping-report.json para revisão. Ele copia apenas os vídeos mapeados. Não garante cobertura de todo o catálogo, qualidade visual, nem valida direitos autorais.

A autorização dos vídeos e o primeiro build com o conjunto HD ainda estão pendentes.

## Verificação da reprodução e do pacote

O player de HD usa a proporção original 16:9 e o URL local do APK, sem carregar esses vídeos grandes no cache de pequenos clipes. Quando a fonte muda, uma falha anterior é limpa. O verificador compara os arquivos referenciados no índice com o diretório dist, os assets Android sincronizados e o APK final. A CI também gera um vídeo sintético Full HD com FFmpeg para testar o caminho de importação e a rejeição de associações por ID/equipamento incorretos; esse vídeo não é distribuído no APK. Testes reais de reprodução e de fluidez em um telefone ainda são necessários. A fonte externa continua opcional e nenhum vídeo de terceiros foi incorporado no build público.

## Download seletivo para uso local

A ferramenta usa os links de download publicados no README do fornecedor e a revisão fixa já auditada. Requer Node 22, Git e FFmpeg. Executar a partir da raiz do TeteFit:

```bash
node scripts/fetch-video-library.mjs --plan private-media/free-exercise-db-with-videos
node scripts/fetch-video-library.mjs --download private-media/free-exercise-db-with-videos
```

O plano baixa somente os metadados e gera DOWNLOAD-PLAN.json. O download usa até três transferências simultâneas, aceita apenas o host e os caminhos publicados pela fonte, salva primeiro em arquivo temporário, valida resolução e codec, reaproveita arquivos válidos e registra tamanho e SHA-256. Em caso de falha, repetir o comando. Os hashes documentam a cópia baixada, não comprovam autenticidade ou licença. Nenhum vídeo é baixado pela CI, nem publicado automaticamente. O script não cria VIDEO-LICENSE.txt, pois não pode conceder direitos de mídia. A confirmação da licença continua necessária para empacotar/distribuir os vídeos; para uso pessoal local, respeite os termos da fonte. Os downloads reais ainda não foram executados nem verificados.
