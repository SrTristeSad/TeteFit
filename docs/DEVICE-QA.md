# Testes de instalação em aparelho físico

O build experimental validado em 47822712558 está disponível nos artefatos da CI. Não confunda aprovação de assinatura ou inicialização com validação completa de comportamento. A chave definitiva permanece com o proprietário.

Antes de atualizar ou desinstalar, exporte backup JSON e, quando houver mídia personalizada, ZIP. Não desinstale a versão de teste para resolver conflito de assinatura sem verificar o backup em outra instalação.

## Roteiro de aceitação

- [ ] Instalar o APK experimental em aparelho Android e iniciar sem conexão (modo avião).
- [ ] Confirmar interface em português, tema rosa/vinho e funcionamento offline.
- [ ] Criar uma ficha de treino doméstico sem equipamentos, agendar e registrar séries e repetições.
- [ ] Comparar a mesma animação nos modos Original, Melhorada e Leve; observar contornos, fluidez e calor. Alternar exercícios, minimizar a animação e retornar do segundo plano.
- [ ] Criar um alarme para alguns minutos à frente e conceder notificações e alarmes exatos. Bloquear a tela, confirmar toque e botão Desligar. Repetir após reiniciar o aparelho.
- [ ] Exportar JSON e ZIP; restaurar em instalação de teste separada e conferir fichas, histórico e horários. Conferir que backup antigo não apaga alarmes existentes.
- [ ] Restaurar alarmes sem permissões e concedê-las posteriormente na agenda.
- [ ] Compilar release com a chave privada local, instalar, registrar um treino de teste e atualizar com a mesma chave e um versionCode maior. Conferir dados e alarmes.
- [ ] Verificar que a chave e a senha permanecem fora do repositório.

## Critério para finalizar

Anotar aparelho, versão Android, commit, versão do APK, resultado e reprodução de qualquer falha. O teste de emulador verifica apenas instalação e tela inicial offline, não confirma toque com tela bloqueada, qualidade da GPU ou migração de dados reais.

Nota: a CI 47831281734 aprovou os builds, mas o AVD não iniciou; o aplicativo ainda não foi testado nesse emulador. O ambiente de boot foi corrigido para a próxima execução.
