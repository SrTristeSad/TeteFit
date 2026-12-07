# Instalação definitiva do TeteFit

A versão de teste permanece em `com.srtristesad.tetefit.offline.test`. A versão definitiva usa `com.srtristesad.tetefit.offline`, sem modo debug e sem permissão de internet. Ambas podem coexistir.

## 1. Criar uma chave privada UMA vez

Em um ambiente Bash com Java 21 e Android SDK API 36, crie uma chave fora do repositório. O keytool solicitará as senhas interativamente.

```bash
mkdir -p "$HOME/.tetefit-signing"
chmod 700 "$HOME/.tetefit-signing"
keytool -genkeypair -keystore "$HOME/.tetefit-signing/tetefit.p12" \
  -storetype PKCS12 -alias tetefit -keyalg RSA -keysize 3072 -validity 10000
chmod 600 "$HOME/.tetefit-signing/tetefit.p12"
```

Guarde cópias seguras e separadas da chave e da senha. Nunca as envie ao GitHub, ao chat ou a terceiros. Não gere outra chave a cada atualização.

## 2. Compilar

No diretório do TeteFit:

```bash
export TETEFIT_KEYSTORE="$HOME/.tetefit-signing/tetefit.p12"
export TETEFIT_KEY_ALIAS=tetefit
export TETEFIT_VERSION_CODE=58
read -r -s -p "Senha da chave: " TETEFIT_KEYSTORE_PASSWORD
echo
export TETEFIT_KEYSTORE_PASSWORD
bash scripts/build-android.sh release
unset TETEFIT_KEYSTORE_PASSWORD TETEFIT_KEY_PASSWORD
```

O arquivo produzido será `dist/TeteFit.apk`. A compilação verifica assinatura, pacote, versão, alinhamento, ausência de depuração, ausência de permissões de rede e componentes de alarme. As próximas versões precisam de código crescente (59, 60, etc.) e da mesma chave. O script não armazena senhas nem envia a chave para a CI.

## 3. Migrar da versão experimental

Exporte o backup dos treinos na versão de teste antes de instalar a definitiva. Como são pacotes distintos, o Android não transfere dados automaticamente. Importe o backup e confirme fichas, histórico e cargas antes de remover a versão de teste. Backups novos incluem os alarmes semanais; confira a agenda e conceda novamente as permissões do Android. Backups antigos preservam os alarmes existentes. Depois de migrar, atualize a versão definitiva sobre a anterior com a mesma assinatura, sem desinstalar.

## Validação

A chave privada ainda não foi criada. O fluxo release versão 58 já compilou e passou na verificação do APK com chave descartável na CI 47821764137. A comparação entre duas versões ainda precisa passar após a correção da leitura do certificado. Nenhuma instalação em dispositivo foi realizada. A CI publica apenas o APK experimental e foi configurada para testar duas versões release com uma chave descartável, sem publicar os APKs release. Esse teste não utiliza a chave pessoal do proprietário. Não há garantia de migração automática de dados ou funcionamento em aparelho físico.
