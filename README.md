# Só Hoje — v1.2.1 demo white-label

**Não precisa treinar perfeito. Só precisa caber no seu dia.**

App de rotina e corrida para dias reais: check-in de 10 segundos, missão adaptada ao sono, tempo, corpo e lugar, timer, semana com constância flexível e progresso sem ranking. Adaptar não quebra a sequência.

A v1.2.1 é a versão de demonstração para vender para empresas: abertura animada, microanimações e vibração, celebração ao concluir, frase do dia, conquistas, níveis de constância, desafio de 7 dias, calendário do mês, card da semana compartilhável como imagem e aba Empresa com foto/logo da galeria ou logo de exemplo, nome, slogan e cor aplicados no app inteiro (cabeçalho, botões, abas, abertura animada mais longa e card da semana), prévia do app do cliente e painel demonstrativo do treinador. Na demonstração o nome muda dentro do app; no build final da empresa, nome e ícone da tela inicial também vão com a marca dela.

## Como testar no celular

Pré-requisitos: Node.js instalado no Mac e o app **Expo Go** atualizado no celular (este projeto usa Expo SDK 58).

```bash
cd so-hoje-app
npm install
npx expo start
```

Com o celular e o Mac na mesma rede Wi-Fi, escaneie o QR code que aparece no terminal com o Expo Go (Android) ou com a câmera (iPhone).

Se a rede bloquear a conexão, tente:

```bash
npx expo start --tunnel
```

## O que testar primeiro

1. **Onboarding:** nome, nível e meta semanal.
2. **Check-in normal:** dormiu bem + 20 min + corpo ok + rua → corrida ou caminhada com trotes.
3. **Check-in de dia ruim:** dormiu mal + cansado → missão leve de 12 min.
4. **Chuva:** em casa + 20 min → mobilidade ou fortalecimento.
5. **Dor forte:** a missão vira descanso, com aviso de saúde.
6. **Timer:** começar, pausar, concluir agora, marcar esforço e salvar.
7. **Trocar por algo mais leve:** a missão diminui sem quebrar a constância.
8. **Semana e Progresso:** fechar o dia e ver os dois atualizarem.
9. **Você → Carregar semana de exemplo:** vê o app cheio sem esperar uma semana.
10. **Lembrete diário:** ativar na aba Você e permitir notificações.
11. **Conquistas e desafio:** aba Progresso, começar o desafio de 7 dias.
12. **Card da semana:** aba Semana, compartilhar como imagem.
13. **Modo empresa:** aba Empresa, escolher foto/logo, trocar nome/slogan/cor, ativar “Aplicar no app inteiro” e ver a animação de entrada com a marca.

## Stack e decisões do MVP

- Expo SDK 58 + React Native 0.88 + React 19 + TypeScript.
- **Sem back-end e sem login:** dados salvos no aparelho com AsyncStorage, funciona offline.
- **Sem GPS no MVP:** o diferencial é a decisão diária, não o mapa. Distância é opcional e manual ao concluir.
- **Sem IA no começo:** regras de adaptação claras e testáveis em `src/logic.ts`.
- Lembrete local diário com `expo-notifications` (funciona no Expo Go; push remoto não é usado).

## Estrutura

- `src/App.tsx` — telas Hoje, Semana, Progresso e Você, timer e estado do app.
- `src/logic.ts` — tipos, regras de adaptação, missão mais leve e constância flexível.
- `src/notifications.ts` — lembrete local diário.
- `assets/` — ícone e splash.

## Validação

```bash
npm run typecheck
npm run lint
npx expo-doctor
npx expo export --platform android
```

## Próximos passos possíveis

- Desafio com um amigo (constância compartilhada).
- Plano adaptativo de 4–12 semanas para os primeiros 5 km (premium).
- GPS, rotas e Health Connect, só se os testes pedirem.
- Plano para assessorias acompanharem alunos.

> O Só Hoje sugere movimento leve e descanso; não é orientação médica. Dor forte ou sintomas pedem parar e procurar um profissional de saúde.
